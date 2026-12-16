const chartDefinitions = [
  { selector: "#page-chart", path: "visualizations/trace-pages.json" },
  { selector: "#type-chart", path: "visualizations/trace-categories.json" }
];

const charts = [];
const stageLabels = {
  before: "Before register",
  after: "After reading"
};

async function loadChart({ selector, path }) {
  const container = document.querySelector(selector);
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Could not load ${path} (${response.status}).`);
  }

  const spec = await response.json();
  if (!Array.isArray(spec.data?.values)) {
    throw new Error(`The chart data in ${path} is missing or invalid.`);
  }
  return { container, spec };
}

function showChartError(container, error) {
  const message = document.createElement("p");
  message.className = "chart-error";
  message.textContent = `Visualization unavailable: ${error.message}`;
  container.replaceChildren(message);
}

async function renderCharts(selection) {
  if (typeof vegaEmbed !== "function") {
    for (const { container } of charts) {
      showChartError(container, new Error("The chart library did not load."));
    }
    return;
  }

  const selectedStage = stageLabels[selection];
  await Promise.all(charts.map(async ({ container, spec }) => {
    const filteredSpec = structuredClone(spec);
    filteredSpec.config = {
      ...filteredSpec.config,
      legend: { ...filteredSpec.config?.legend, orient: "bottom", direction: "horizontal", columns: 2 },
      title: { ...filteredSpec.config?.title, offset: 20 }
    };
    filteredSpec.encoding.color.scale.range = ["#ffd6e7", "#eaf0ff"];
    filteredSpec.mark = { ...filteredSpec.mark, stroke: "#777", strokeWidth: 1 };
    if (selectedStage) {
      filteredSpec.data.values = filteredSpec.data.values.filter(
        (observation) => observation.stage === selectedStage
      );
    }
    try {
      await vegaEmbed(container, filteredSpec, { actions: false, renderer: "svg" });
    } catch (error) {
      showChartError(container, error);
    }
  }));
}

async function initializeVisualizations() {
  for (const definition of chartDefinitions) {
    const container = document.querySelector(definition.selector);
    try {
      charts.push(await loadChart(definition));
    } catch (error) {
      showChartError(container, error);
    }
  }

  const filters = Array.from(document.querySelectorAll('input[name="stage-filter"]'));
  for (const filter of filters) {
    filter.addEventListener("change", () => {
      if (filter.checked) renderCharts(filter.value);
    });
  }

  const selectedFilter = filters.find((filter) => filter.checked);
  renderCharts(selectedFilter?.value ?? "both");
}

initializeVisualizations();
