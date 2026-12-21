<script>
  import {
    ControlsComponent,
    SurfaceComponent,
    ShapePaletteComponent,
    MiniviewComponent,
    SurfaceProvider,
    ExportControlsComponent,
  } from '@visuallyjs/browser-ui-svelte';
  import {
    FLOWCHART_SHAPES,
    BASIC_SHAPES,
    CONNECTOR_TYPE_ORTHOGONAL,
    FlowchartBasicEdgeMappings,
  } from '@visuallyjs/browser-ui';
  import FlowchartInspector from './Inspector.svelte';
  import MermaidModal from './MermaidModal.svelte';
  let props = $props();
  const imageDimensions = [
    {
      width: 3000,
    },
    {
      width: 1200,
    },
    {
      width: 800,
    },
  ];
  const paletteIconSize = {
    width: 48,
    height: 36,
  };
  let diagramOptions = $derived.by(() => ({
    zoomToFit: true,
    grid: {
      size: {
        width: 50,
        height: 50,
      },
    },
    edges: {
      showLabels: true,
      avoidVertices: true,
      propertyMappings: FlowchartBasicEdgeMappings({
        lineThickness: true,
      }),
      allowUnattached: true,
      connector: {
        type: CONNECTOR_TYPE_ORTHOGONAL,
        options: {
          cornerRadius: 10,
        },
      },
    },
    profile: {
      type: 'diagram',
      lasso: true,
      cells: {
        rotationStops: 4,
      },
    },
    vertices: {
      shapes: {
        sets: [FLOWCHART_SHAPES, BASIC_SHAPES],
      },
    },
  }));
  let modelOptions = $derived.by(() => ({
    beforeStartConnect: () => ({
      markers: 'targetArrow',
    }),
  }));
</script>

<div class="vjs-flowchart">
  <SurfaceProvider>
    {#if props.hideInspector !== true}<FlowchartInspector></FlowchartInspector>{/if}
    <div class="vjs-flowchart-canvas">
      <SurfaceComponent options={diagramOptions} {modelOptions} url={props.url}>
        <ControlsComponent></ControlsComponent><ExportControlsComponent
          imageOptions={{
            dimensions: imageDimensions,
          }}
        ></ExportControlsComponent><MermaidModal></MermaidModal><MiniviewComponent
          className="vjs-flowchart-miniview"
        ></MiniviewComponent>
      </SurfaceComponent>
    </div>
    {#if props.hidePalette !== true}<div class="vjs-flowchart-palette">
        <ShapePaletteComponent iconSize={paletteIconSize} showLabels={true} allowDropOnEdge={true}
        ></ShapePaletteComponent>
      </div>{/if}
  </SurfaceProvider>
</div>
