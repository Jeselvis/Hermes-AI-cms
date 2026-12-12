// Example of a model-authored pure render function (sandboxed pure-function tier).
// Runs in an isolated engine with no DOM, network, clock or randomness.
// Input: props from the host. Output: a declarative tree the host renders natively.
export function render(props, helpers) {
  const { rows, range } = props;
  const visible = rows.filter(r => r.date >= range.from && r.date <= range.to);
  const byRegion = helpers.groupBy(visible, r => r.region);

  return {
    type: 'chart',
    spec: {
      mark: 'bar',
      data: Object.entries(byRegion).map(([region, rs]) => ({
        region,
        total: helpers.sum(rs, r => r.amount)
      })),
      encoding: { x: 'region', y: 'total' }
    },
    // Maps chart interactions to events declared in the manifest.
    on: { pointSelected: 'region' }
  };
}
