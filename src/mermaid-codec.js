const DEFAULT_FILL = "#ffffff";
const DEFAULT_OUTLINE = "#3196aa";
const DEFAULT_COLOR = "#3196aa";

function sanitizeMermaidId(rawId, usedIds) {
    let base = String(rawId || "n")
        .replace(/[^A-Za-z0-9_]/g, "_")
        .replace(/^(\d)/, "n_$1");
    if (!base || /^(end|subgraph|graph|flowchart|style|classDef|class|click|linkStyle)$/i.test(base)) {
        base = `n_${base || "node"}`;
    }
    let candidate = base;
    let suffix = 2;
    while (usedIds.has(candidate)) {
        candidate = `${base}_${suffix++}`;
    }
    usedIds.add(candidate);
    return candidate;
}

function escapeMermaidLabel(text) {
    return String(text ?? "")
        .replace(/"/g, "#quot;")
        .replace(/\r?\n/g, "<br/>")
        .trim();
}

function unescapeMermaidLabel(text) {
    let s = String(text ?? "").trim();
    if ((s.startsWith("\"") && s.endsWith("\"")) || (s.startsWith("'") && s.endsWith("'"))) {
        s = s.slice(1, -1);
    }
    return s
        .replace(/#quot;/g, "\"")
        .replace(/#59;/g, ";")
        .replace(/<br\s*\/?>/gi, "\n")
        .trim();
}

function formatNodeDeclaration(mid, type, label) {
    const escaped = escapeMermaidLabel(label || mid);
    const t = String(type || "process").toLowerCase();
    switch (t) {
        case "decision":
        case "diamond":
            return `${mid}{"${escaped}"}`;
        case "terminus":
        case "start":
        case "end":
        case "stadium":
            return `${mid}(["${escaped}"])`;
        case "database":
        case "cylinder":
            return `${mid}[("${escaped}")]`;
        case "subroutine":
        case "predefinedprocess":
            return `${mid}[["${escaped}"]]`;
        case "inputoutput":
        case "data":
        case "parallelogram":
            return `${mid}[/"${escaped}"/]`;
        case "circle":
            return `${mid}(("${escaped}"))`;
        case "hexagon":
        case "preparation":
            return `${mid}{{"${escaped}"}}`;
        case "roundrect":
            return `${mid}("${escaped}")`;
        case "process":
        case "rectangle":
        default:
            return `${mid}["${escaped}"]`;
    }
}

function defaultSizeForType(type) {
    switch (type) {
        case "decision":
            return { width: 200, height: 150 };
        case "circle":
            return { width: 120, height: 120 };
        case "terminus":
        case "process":
        default:
            return { width: 200, height: 100 };
    }
}

function inferDirection(nodes) {
    if (!nodes || nodes.length < 2) return "TD";
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const n of nodes) {
        const x = n.x ?? 0;
        const y = n.y ?? 0;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
    }
    const spanX = maxX - minX;
    const spanY = maxY - minY;
    return spanX > spanY * 1.6 ? "LR" : "TD";
}

function formatEdgeArrow(edge) {
    const data = edge.data || {};
    const markers = data.markers || "targetArrow";
    const isDashed = Boolean(data.dashstyle) || data.lineStyle === "dashed" || data.lineStyle === "dotted";
    const isThick = data.thickness === "thick" || data.thickness === "heavy";
    const label = escapeMermaidLabel(data.label || "");

    let op;
    if (isDashed) {
        if (markers === "bothArrows") op = "<-.->";
        else if (markers === "none") op = "-.-";
        else op = "-.->";
    } else if (isThick) {
        if (markers === "bothArrows") op = "<==>";
        else if (markers === "none") op = "===";
        else op = "==>";
    } else {
        if (markers === "bothArrows") op = "<-->";
        else if (markers === "none") op = "---";
        else op = "-->";
    }

    return label ? `${op}|"${label}"|` : op;
}

/**
 * Exports a VisuallyJS flowchart JSON snapshot (`model.exportData()`)
 * to Mermaid `flowchart` syntax.
 */
export function exportMermaid(json, { direction, includeStyles = true } = {}) {
    const groups = Array.isArray(json?.groups) ? json.groups : [];
    const nodes = Array.isArray(json?.nodes) ? json.nodes : [];
    const edges = Array.isArray(json?.edges) ? json.edges : [];

    const dir = direction || inferDirection(nodes);
    const usedIds = new Set();
    const idMap = new Map();

    groups.forEach((g) => {
        idMap.set(g.id, sanitizeMermaidId(g.id, usedIds));
    });
    nodes.forEach((n) => {
        idMap.set(n.id, sanitizeMermaidId(n.id, usedIds));
    });

    const lines = [`flowchart ${dir}`];

    // Group nodes by parent group
    const nodesByGroup = new Map();
    const rootNodes = [];
    for (const n of nodes) {
        if (n.group && idMap.has(n.group)) {
            if (!nodesByGroup.has(n.group)) nodesByGroup.set(n.group, []);
            nodesByGroup.get(n.group).push(n);
        } else {
            rootNodes.push(n);
        }
    }

    // Emit subgraphs
    for (const g of groups) {
        const gid = idMap.get(g.id);
        const title = escapeMermaidLabel(g.label || g.name || g.id);
        lines.push(`    subgraph ${gid} ["${title}"]`);
        const members = nodesByGroup.get(g.id) || [];
        for (const n of members) {
            lines.push(`        ${formatNodeDeclaration(idMap.get(n.id), n.type, n.label || n.name || n.id)}`);
        }
        lines.push("    end");
    }

    // Emit top-level nodes
    for (const n of rootNodes) {
        lines.push(`    ${formatNodeDeclaration(idMap.get(n.id), n.type, n.label || n.name || n.id)}`);
    }

    // Emit edges
    for (const edge of edges) {
        if (!idMap.has(edge.source) || !idMap.has(edge.target)) continue;
        const src = idMap.get(edge.source);
        const tgt = idMap.get(edge.target);
        const arrow = formatEdgeArrow(edge);
        lines.push(`    ${src} ${arrow} ${tgt}`);
    }

    // Emit node style directives
    if (includeStyles) {
        for (const n of nodes) {
            const props = [];
            if (n.fill) props.push(`fill:${n.fill}`);
            if (n.outline) props.push(`stroke:${n.outline}`);
            if (n.color) props.push(`color:${n.color}`);
            if (n.outlineWidth != null) props.push(`stroke-width:${n.outlineWidth}px`);
            if (props.length > 0) {
                lines.push(`    style ${idMap.get(n.id)} ${props.join(",")}`);
            }
        }
    }

    return lines.join("\n") + "\n";
}

// Shape patterns ordered from most specific (multi-char delimiters) to least specific
const SHAPE_PATTERNS = [
    { re: /^([A-Za-z0-9_-]+)\s*\(\[([\s\S]*)\]\)$/, type: "terminus" },
    { re: /^([A-Za-z0-9_-]+)\s*\[\(([\s\S]*)\)\]$/, type: "database" },
    { re: /^([A-Za-z0-9_-]+)\s*\[\[([\s\S]*)\]\]$/, type: "subroutine" },
    { re: /^([A-Za-z0-9_-]+)\s*\(\(([\s\S]*)\)\)$/, type: "circle" },
    { re: /^([A-Za-z0-9_-]+)\s*\{\{([\s\S]*)\}\}$/, type: "hexagon" },
    { re: /^([A-Za-z0-9_-]+)\s*\[\/([\s\S]*)\/\]$/, type: "inputOutput" },
    { re: /^([A-Za-z0-9_-]+)\s*\[\\([\s\S]*)\\\]$/, type: "inputOutput" },
    { re: /^([A-Za-z0-9_-]+)\s*\{([\s\S]*)\}$/, type: "decision" },
    { re: /^([A-Za-z0-9_-]+)\s*\(([\s\S]*)\)$/, type: "roundRect" },
    { re: /^([A-Za-z0-9_-]+)\s*\[([\s\S]*)\]$/, type: "process" }
];

function parseNodeToken(rawToken) {
    let token = rawToken.trim();
    let className = null;
    const classSplit = token.match(/^([\s\S]+?):::([A-Za-z0-9_-]+)$/);
    if (classSplit) {
        token = classSplit[1].trim();
        className = classSplit[2].trim();
    }

    for (const { re, type } of SHAPE_PATTERNS) {
        const m = token.match(re);
        if (m) {
            return {
                id: m[1].trim(),
                type,
                label: unescapeMermaidLabel(m[2]),
                explicitShape: true,
                className
            };
        }
    }

    const bare = token.match(/^([A-Za-z0-9_-]+)$/);
    if (bare) {
        return {
            id: bare[1].trim(),
            type: null,
            label: null,
            explicitShape: false,
            className
        };
    }

    return null;
}

// Matches Mermaid flowchart edge operators (including optional inline or pipe labels)
const RE_EDGE_OPERATOR = /(\s+)(<-->|<==>|<-.->|-->|==>|-\.->|---|===|-\.-|--\s+[^-][^]*?\s+-->|==\s+[^=][^]*?\s+==>|-\.\s+[^.][^]*?\s+\.->)(?:\|([^|]*)\|)?(\s+)/;

function parseEdgeOperator(opText, pipeLabel) {
    let label = pipeLabel != null ? unescapeMermaidLabel(pipeLabel) : "";
    let markers = "targetArrow";
    let thickness = "medium";
    let dashstyle = undefined;

    const inlineSolid = opText.match(/^--\s+([\s\S]+?)\s+(-->|---)$/);
    const inlineThick = opText.match(/^==\s+([\s\S]+?)\s+(==>|===)$/);
    const inlineDashed = opText.match(/^-\.\s+([\s\S]+?)\s+(\.->|\.-)$/);

    let coreOp = opText;
    if (inlineSolid) {
        label = unescapeMermaidLabel(inlineSolid[1]);
        coreOp = inlineSolid[2];
    } else if (inlineThick) {
        label = unescapeMermaidLabel(inlineThick[1]);
        coreOp = inlineThick[2];
    } else if (inlineDashed) {
        label = unescapeMermaidLabel(inlineDashed[1]);
        coreOp = inlineDashed[2] === ".->" ? "-.->" : "-.-";
    }

    if (coreOp.includes(".")) {
        dashstyle = "4 4";
    }
    if (coreOp.includes("=")) {
        thickness = "thick";
    }
    if (coreOp.startsWith("<") && coreOp.endsWith(">")) {
        markers = "bothArrows";
    } else if (!coreOp.endsWith(">")) {
        markers = "none";
    }

    return { label, markers, thickness, dashstyle };
}

function parseStyleProps(rawProps) {
    const out = {};
    const parts = rawProps.split(",");
    for (const part of parts) {
        const idx = part.indexOf(":");
        if (idx === -1) continue;
        const k = part.slice(0, idx).trim().toLowerCase();
        const v = part.slice(idx + 1).trim();
        if (k === "fill") out.fill = v;
        else if (k === "stroke") out.outline = v;
        else if (k === "color") out.color = v;
        else if (k === "stroke-width") {
            const num = parseFloat(v);
            if (!Number.isNaN(num)) out.outlineWidth = num;
        }
    }
    return out;
}

function computeLayeredLayout(nodes, edges, direction) {
    const isHorizontal = direction === "LR" || direction === "RL";
    const isReversed = direction === "BT" || direction === "RL";

    const nodeIds = nodes.map((n) => n.id);
    const inDegree = new Map(nodeIds.map((id) => [id, 0]));
    const adj = new Map(nodeIds.map((id) => [id, []]));

    for (const e of edges) {
        if (!adj.has(e.source) || !adj.has(e.target) || e.source === e.target) continue;
        adj.get(e.source).push(e.target);
        inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
    }

    // Longest-path topological layering (cycle-safe via visited cap)
    const layer = new Map(nodeIds.map((id) => [id, 0]));
    const queue = nodeIds.filter((id) => inDegree.get(id) === 0);
    if (queue.length === 0 && nodeIds.length > 0) {
        queue.push(nodeIds[0]);
    }

    const visited = new Set();
    while (queue.length > 0) {
        const u = queue.shift();
        visited.add(u);
        const nextLayer = (layer.get(u) || 0) + 1;
        for (const v of adj.get(u) || []) {
            if (nextLayer > (layer.get(v) || 0) && nextLayer <= nodeIds.length) {
                layer.set(v, nextLayer);
            }
            const deg = (inDegree.get(v) || 1) - 1;
            inDegree.set(v, deg);
            if (deg <= 0 && !visited.has(v)) {
                visited.add(v);
                queue.push(v);
            }
        }
    }

    const buckets = new Map();
    let maxLayer = 0;
    for (const n of nodes) {
        const l = layer.get(n.id) || 0;
        if (l > maxLayer) maxLayer = l;
        if (!buckets.has(l)) buckets.set(l, []);
        buckets.get(l).push(n);
    }

    const stepX = 300;
    const stepY = 250;
    const snap50 = (v) => Math.round(v / 50) * 50;

    for (const [l, list] of buckets.entries()) {
        const effectiveLayer = isReversed ? maxLayer - l : l;
        list.forEach((n, idx) => {
            const offset = (idx - (list.length - 1) / 2);
            if (isHorizontal) {
                n.x = snap50(effectiveLayer * stepX);
                n.y = snap50(offset * stepY);
            } else {
                n.x = snap50(offset * stepX);
                n.y = snap50(effectiveLayer * stepY);
            }
        });
    }
}

/**
 * Parses Mermaid `flowchart` / `graph` syntax into a VisuallyJS flowchart
 * dataset `{ groups, nodes, edges }` with clean automatic layered layout.
 */
export function importMermaid(text) {
    const rawLines = String(text ?? "").split(/\r?\n/);
    const warnings = [];
    let direction = "TD";

    // Strip leading blank lines and optional YAML frontmatter (`--- ... ---`)
    let startIdx = 0;
    while (startIdx < rawLines.length && rawLines[startIdx].trim() === "") {
        startIdx++;
    }
    if (rawLines[startIdx]?.trim() === "---") {
        const endFm = rawLines.findIndex((l, idx) => idx > startIdx && l.trim() === "---");
        if (endFm > startIdx) startIdx = endFm + 1;
    }

    const nodeOrder = [];
    const nodeMap = new Map();
    const groups = [];
    const groupMap = new Map();
    const edges = [];
    const classDefs = new Map();
    const pendingClasses = [];
    const subgraphStack = [];

    const ensureNode = (parsed) => {
        if (!parsed || !parsed.id) return null;
        const currentGroup = subgraphStack[subgraphStack.length - 1]?.id || null;
        if (!nodeMap.has(parsed.id)) {
            const type = parsed.type || "process";
            const { width, height } = defaultSizeForType(type);
            const node = {
                id: parsed.id,
                type,
                label: parsed.label ?? parsed.id,
                x: 0,
                y: 0,
                width,
                height,
                fill: DEFAULT_FILL,
                outline: DEFAULT_OUTLINE,
                color: DEFAULT_COLOR,
                outlineWidth: 2,
                ...(currentGroup ? { group: currentGroup } : {})
            };
            nodeMap.set(parsed.id, node);
            nodeOrder.push(node);
        } else {
            const existing = nodeMap.get(parsed.id);
            if (parsed.explicitShape && parsed.type) {
                existing.type = parsed.type;
                const { width, height } = defaultSizeForType(parsed.type);
                existing.width = width;
                existing.height = height;
            }
            if (parsed.label != null) {
                existing.label = parsed.label;
            }
            if (currentGroup && !existing.group) {
                existing.group = currentGroup;
            }
        }
        if (parsed.className) {
            pendingClasses.push({ id: parsed.id, className: parsed.className });
        }
        return nodeMap.get(parsed.id);
    };

    for (let i = startIdx; i < rawLines.length; i++) {
        // Strip inline comments and trailing semicolons
        const line = rawLines[i].replace(/%%.*$/, "").trim().replace(/;+$/, "").trim();
        if (!line) continue;

        // Header: flowchart TD / graph LR
        const headerMatch = line.match(/^(?:flowchart|graph)\s+(TD|TB|BT|LR|RL)$/i);
        if (headerMatch) {
            direction = headerMatch[1].toUpperCase() === "TB" ? "TD" : headerMatch[1].toUpperCase();
            continue;
        }
        if (/^(?:flowchart|graph)$/i.test(line)) {
            continue;
        }
        if (/^direction\s+(TD|TB|BT|LR|RL)$/i.test(line)) {
            continue;
        }

        // Subgraph start
        const subMatch = line.match(/^subgraph\s+([^\s[]+)(?:\s*\[([\s\S]+)\])?$/i);
        if (subMatch) {
            const id = subMatch[1].trim();
            const label = subMatch[2] ? unescapeMermaidLabel(subMatch[2]) : id;
            if (!groupMap.has(id)) {
                const g = { id, label, type: "default" };
                groupMap.set(id, g);
                groups.push(g);
            }
            subgraphStack.push(groupMap.get(id));
            continue;
        }
        if (/^end$/i.test(line)) {
            subgraphStack.pop();
            continue;
        }

        // Style directive: style <id> fill:...,stroke:...
        const styleMatch = line.match(/^style\s+([^\s]+)\s+(.+)$/i);
        if (styleMatch) {
            const target = nodeMap.get(styleMatch[1].trim());
            if (target) {
                Object.assign(target, parseStyleProps(styleMatch[2]));
            }
            continue;
        }

        // classDef <name> <props>
        const classDefMatch = line.match(/^classDef\s+([^\s]+)\s+(.+)$/i);
        if (classDefMatch) {
            classDefs.set(classDefMatch[1].trim(), parseStyleProps(classDefMatch[2]));
            continue;
        }

        // class <id1,id2> <className>
        const classMatch = line.match(/^class\s+([^\s]+)\s+([^\s]+)$/i);
        if (classMatch) {
            const ids = classMatch[1].split(",").map((s) => s.trim()).filter(Boolean);
            const cls = classMatch[2].trim();
            ids.forEach((id) => pendingClasses.push({ id, className: cls }));
            continue;
        }

        if (/^(?:click|linkStyle)\b/i.test(line)) {
            continue;
        }

        // Edge chain (supports `A --> B`, `A -->|YES| B`, `A --> B --> C`, and `A & B --> C`)
        if (RE_EDGE_OPERATOR.test(line)) {
            let remaining = line;
            let prevGroup = null;
            let matchedAny = false;

            while (true) {
                const m = remaining.match(RE_EDGE_OPERATOR);
                if (!m) break;
                matchedAny = true;
                const leftStr = remaining.slice(0, m.index).trim();
                const opSpec = parseEdgeOperator(m[2].trim(), m[3]);
                remaining = remaining.slice(m.index + m[0].length).trim();

                const leftNodes = leftStr
                    ? leftStr.split(/\s*&\s*/).map(parseNodeToken).map(ensureNode).filter(Boolean)
                    : prevGroup || [];

                // Check if another edge operator follows in `remaining`
                const nextMatch = remaining.match(RE_EDGE_OPERATOR);
                const rightStr = nextMatch ? remaining.slice(0, nextMatch.index).trim() : remaining;
                const rightNodes = rightStr.split(/\s*&\s*/).map(parseNodeToken).map(ensureNode).filter(Boolean);

                for (const src of leftNodes) {
                    for (const tgt of rightNodes) {
                        edges.push({
                            source: src.id,
                            target: tgt.id,
                            data: {
                                label: opSpec.label,
                                color: "#000000",
                                markers: opSpec.markers,
                                thickness: opSpec.thickness,
                                ...(opSpec.dashstyle ? { dashstyle: opSpec.dashstyle } : {})
                            }
                        });
                    }
                }

                prevGroup = rightNodes;
                if (!nextMatch) break;
                remaining = remaining.slice(nextMatch.index);
            }

            if (matchedAny) continue;
        }

        // Standalone node declaration
        const standalone = parseNodeToken(line);
        if (standalone) {
            ensureNode(standalone);
            continue;
        }

        warnings.push(`Line ${i + 1}: unrecognized syntax "${line}"`);
    }

    // Apply classDef styles
    for (const { id, className } of pendingClasses) {
        const node = nodeMap.get(id);
        const props = classDefs.get(className);
        if (node && props) {
            Object.assign(node, props);
        }
    }

    computeLayeredLayout(nodeOrder, edges, direction);

    return {
        data: {
            ...(groups.length > 0 ? { groups } : {}),
            nodes: nodeOrder,
            edges
        },
        direction,
        warnings
    };
}
