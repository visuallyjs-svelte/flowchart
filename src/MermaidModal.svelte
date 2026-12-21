<script>
  import { useSurface } from '@visuallyjs/browser-ui-svelte';
  import { exportMermaid, importMermaid } from './mermaid-codec.js';
  import { tick } from 'svelte';
  const surface = useSurface();
  let open = $state.raw(false);
  let tab = $state.raw('export');
  let copied = $state.raw(false);
  let includeStyles = $state.raw(true);
  let importText = $state.raw('');
  let feedback = $state.raw(null);
  let fileInputRef = $state.raw(null);
  let getExported = () => {
    if (!surface.current?.model) return '';
    return exportMermaid(surface.current.model.exportData(), {
      includeStyles: includeStyles,
    });
  };
  let handleOpen = () => {
    importText = getExported();
    feedback = null;
    tab = 'export';
    open = true;
  };
  let handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getExported());
      copied = true;
      setTimeout(() => (copied = false), 1800);
    } catch {
      feedback = {
        type: 'error',
        message: 'Clipboard copy failed — select and copy manually.',
      };
    }
  };
  let handleDownload = () => {
    const blob = new Blob([getExported()], {
      type: 'text/plain;charset=utf-8',
    });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = 'flowchart.mmd';
    a.click();
    URL.revokeObjectURL(href);
  };
  let handleFileLoad = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      importText = String(reader.result || '');
      feedback = null;
    };
    reader.readAsText(file);
    e.target.value = '';
  };
  let handleImport = async () => {
    if (!surface.current?.model) return;
    const { data, warnings } = importMermaid(importText);
    if (data.nodes.length === 0 && data.edges.length === 0) {
      feedback = {
        type: 'error',
        message: 'No nodes or edges found in the Mermaid input.',
      };
      return;
    }
    surface.current.model.clear();
    await tick();
    surface.current.model.load({
      data,
    });
    setTimeout(() => surface.current.zoomToFit?.(), 0);
    if (warnings.length > 0) {
      feedback = {
        type: 'warning',
        message: `Imported with ${warnings.length} warning(s): ${warnings.slice(0, 3).join('; ')}`,
      };
    } else {
      open = false;
    }
  };
  function portal(node) {
    document.body.appendChild(node);
    return {
      destroy: () => node.remove(),
    };
  }
</script>

<div class="vjs-flowchart-mermaid-trigger">
  <button type="button" onclick={handleOpen} title="Import or export Mermaid flowchart syntax">
    Mermaid
  </button>
</div>
{#if open}<div
    use:portal
    class="vjs-mermaid-backdrop"
    onclick={() => (open = false)}
    onwheel={(e) => e.stopPropagation()}
  >
    <div class="vjs-mermaid-modal" onclick={(e) => e.stopPropagation()}>
      <div class="vjs-mermaid-header">
        <h3>Mermaid Flowchart</h3>
        <button type="button" class="vjs-mermaid-close" onclick={() => (open = false)} aria-label="Close">
          ×
        </button>
      </div>
      <div class="vjs-mermaid-tabs">
        <button
          type="button"
          class={`vjs-mermaid-tab ${tab === 'export' ? 'active' : ''}`}
          onclick={() => {
            tab = 'export';
            feedback = null;
          }}
        >
          Export
        </button>
        <button
          type="button"
          class={`vjs-mermaid-tab ${tab === 'import' ? 'active' : ''}`}
          onclick={() => {
            tab = 'import';
            feedback = null;
          }}
        >
          Import
        </button>
      </div>
      {#if tab === 'export'}<div class="vjs-mermaid-body">
          <label class="vjs-mermaid-toggle">
            <input
              type="checkbox"
              checked={includeStyles}
              onchange={(e) => (includeStyles = e.target.checked)}
            />
            Include node colors (`style` directives)
          </label>
          <textarea class="vjs-mermaid-code" readOnly={true} value={getExported()} rows={16}></textarea>
          {#if feedback}<div class={`vjs-mermaid-feedback ${feedback.type}`}>{feedback.message}</div>{/if}
          <div class="vjs-mermaid-actions">
            <button type="button" class="vjs-mermaid-btn" onclick={handleCopy}>
              {#if copied}{'Copied!'}{:else}{'Copy Mermaid'}{/if}
            </button>
            <button type="button" class="vjs-mermaid-btn vjs-mermaid-btn-primary" onclick={handleDownload}>
              Download .mmd
            </button>
          </div>
        </div>{:else}<div class="vjs-mermaid-body">
          <textarea
            class="vjs-mermaid-code"
            value={importText}
            oninput={(e) => {
              importText = e.target.value;
              feedback = null;
            }}
            placeholder={'flowchart TD\n    A([Start]) --> B{Decision?}\n    B -->|Yes| C[Process]\n    B -->|No| D([End])'}
            rows={16}
          ></textarea>
          {#if feedback}<div class={`vjs-mermaid-feedback ${feedback.type}`}>{feedback.message}</div>{/if}
          <div class="vjs-mermaid-actions">
            <input
              bind:this={fileInputRef}
              type="file"
              accept=".mmd,.mermaid,.txt"
              style:display={'none'}
              onchange={handleFileLoad}
            />
            <button type="button" class="vjs-mermaid-btn" onclick={() => fileInputRef?.click()}>
              Load .mmd File
            </button>
            <button type="button" class="vjs-mermaid-btn vjs-mermaid-btn-primary" onclick={handleImport}>
              Import to Canvas
            </button>
          </div>
        </div>{/if}
    </div>
  </div>{/if}
