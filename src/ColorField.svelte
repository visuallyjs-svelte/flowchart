<script module>
  // Keep recent colours when the inspector switches between node and edge fields.
  const recent = $state([]);
</script>

<script>
  let { propertyName, maxColors = 10, colors = [] } = $props();
  let input;
  function remember() {
    const color = input.value;
    if (!recent.includes(color)) recent.unshift(color);
    recent.splice(maxColors);
  }
  function choose(color) {
    input.value = color;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
</script>

<div class="vjs-color-picker">
  <input type="color" bind:this={input} vjs-att={propertyName} onchange={remember} />
  <div class="vjs-color-picker-swatches">
    {#each new Set([...recent, ...colors]) as color}
      <button
        type="button"
        class="vjs-color-picker-swatch"
        title={color}
        aria-label={color}
        style:background-color={color}
        onclick={() => choose(color)}
      ></button>
    {/each}
  </div>
</div>
