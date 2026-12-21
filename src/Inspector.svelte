<script>
  import ColorField from './ColorField.svelte';
  import { InspectorComponent, EdgePropertyMappingsInspector } from '@visuallyjs/browser-ui-svelte';
  import { Node, Edge } from '@visuallyjs/browser-ui';
  import {
    LINE_WIDTHS,
    PROPERTY_COLOR,
    PROPERTY_FILL,
    PROPERTY_LABEL,
    PROPERTY_OUTLINE,
    PROPERTY_OUTLINE_WIDTH,
    PROPERTY_TEXT,
  } from './constants.ts';
  let selection = $state.raw(null);
</script>

{#snippet renderSelection(current)}
  {#if current?.objectType === Node.objectType}{#if current?.type !== 'label'}<div
        class="vjs-inspector-section"
      >
        <div>Label</div>
        <input type="text" vjs-att={PROPERTY_LABEL} vjs-focus="true" />
      </div>
      <div class="vjs-inspector-section">
        <div>Fill Color</div>
        <ColorField propertyName={PROPERTY_FILL}></ColorField>
      </div>
      <div class="vjs-inspector-section">
        <div>Outline Color</div>
        <ColorField propertyName={PROPERTY_OUTLINE}></ColorField>
      </div>
      <div class="vjs-inspector-section">
        <div>Outline width</div>
        <select vjs-att={PROPERTY_OUTLINE_WIDTH} vjs-datatype="integer">
          {#each LINE_WIDTHS as lw}<option value={lw}>{lw}</option>{/each}
        </select>
      </div>{/if}{#if current?.type === 'label'}<div class="vjs-inspector-section">
        <div>Text</div>
        <input type="text" vjs-att={PROPERTY_TEXT} vjs-focus="true" />
        <label>
          <input type="checkbox" vjs-att="scaled" vjs-default="true" />
          <span>Scaled</span>
        </label>
      </div>
      <div class="vjs-inspector-section">
        <div>Background Color</div>
        <ColorField propertyName="fill"></ColorField>
      </div>{/if}
    <div class="vjs-inspector-section">
      <div>Text Color</div>
      <ColorField propertyName={PROPERTY_COLOR}></ColorField>
    </div>{/if}{#if current?.objectType === Edge.objectType}<div class="vjs-inspector-section">
      <div>Label</div>
      <input type="text" vjs-att={PROPERTY_LABEL} />
    </div>
    <EdgePropertyMappingsInspector></EdgePropertyMappingsInspector>{/if}
{/snippet}
<InspectorComponent className="vjs-flowchart-inspector" bind:current={selection}>
  {#if selection != null}{@render renderSelection(selection)}{/if}
</InspectorComponent>
