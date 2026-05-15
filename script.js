let paused = false;
let stepMode = false;
let animationSpeed = 300;
let stopped = false;

let currentBestNode = null;

const speedSlider = document.getElementById("speedSlider");
const speedValue = document.getElementById("speedValue");

speedSlider.addEventListener("input", () => {
  animationSpeed = Number(speedSlider.value);
  speedValue.innerText = animationSpeed;
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function checkState() {
  if (stopped) {
    throw new Error("STOPPED");
  }

  while (paused) {
    await sleep(100);

    if (stopped) {
      throw new Error("STOPPED");
    }
  }

  if (stepMode) {
    paused = true;
    stepMode = false;
  }
}

function pauseVisualization() {
  paused = !paused;
}

function stepVisualization() {
  paused = false;
  stepMode = true;
}

function resetAll() {
  stopped = true;
  paused = false;

  document.getElementById("dpTable").innerHTML = "";
  document.getElementById("treeContainer").innerHTML = "";

  document.getElementById("maxValue").innerText = "-";
  document.getElementById("selectedItems").innerText = "-";
  document.getElementById("totalWeight").innerText = "-";

  document.getElementById("status").innerText = "Зупинено";
}

function switchTab(tabId, btn = null) {
  document
    .querySelectorAll(".tab-content")
    .forEach((t) => t.classList.remove("active"));

  document
    .querySelectorAll(".tab-btn")
    .forEach((b) => b.classList.remove("tab-active"));

  document.getElementById(tabId).classList.add("active");

  if (btn) {
    btn.classList.add("tab-active");
  } else {
    if (tabId === "dpTab") {
      document.querySelectorAll(".tab-btn")[0].classList.add("tab-active");
    } else {
      document.querySelectorAll(".tab-btn")[1].classList.add("tab-active");
    }
  }
}

function loadDefaultData() {
  document.getElementById("count").value = 7;
  document.getElementById("capacity").value = 24;

  document.getElementById("weights").value = "9,3,3,3,5,8,9";

  document.getElementById("values").value = "11,10,6,4,15,3,12";
}

function validateInput(weights, values, n) {
  if (weights.length !== n || values.length !== n) {
    alert("Кількість предметів не відповідає масивам!");
    return false;
  }

  if (n > 20) {
    alert("Максимум 20 предметів!");
    return false;
  }

  for (let x of [...weights, ...values]) {
    if (isNaN(x)) {
      alert("Всі значення повинні бути числами!");
      return false;
    }
  }

  return true;
}

function updateResults(value, items, weight) {
  document.getElementById("maxValue").innerText = value;
  document.getElementById("selectedItems").innerText = items.join(", ");

  document.getElementById("totalWeight").innerText = weight;
}

async function startVisualization() {
  stopped = false;

  try {
    const n = Number(document.getElementById("count").value);
    const W = Number(document.getElementById("capacity").value);

    const weights = document
      .getElementById("weights")
      .value.split(",")
      .map(Number);

    const values = document
      .getElementById("values")
      .value.split(",")
      .map(Number);

    const algorithm = document.getElementById("algorithm").value;

    if (!validateInput(weights, values, n)) {
      return;
    }

    document.getElementById("dpTable").innerHTML = "";
    document.getElementById("treeContainer").innerHTML = "";

    currentBestNode = null;

    if (algorithm === "dp") {
      switchTab("dpTab");
    } else {
      switchTab("treeTab");
    }

    document.getElementById("status").innerText =
      `Запущено алгоритм: ${algorithm}`;

    switch (algorithm) {
      case "dp":
        await dynamicProgramming(weights, values, W, n);
        break;

      case "greedy":
        await greedyMethod(weights, values, W, n);
        break;

      case "recursive":
        await recursiveVisualization(weights, values, W, n);
        break;

      case "bruteforce":
        await bruteForce(weights, values, W, n);
        break;

      case "bnb":
        await branchAndBound(weights, values, W, n);
        break;
    }

    document.getElementById("status").innerText = "Завершено";
  } catch (err) {
    if (err.message !== "STOPPED") {
      console.error(err);
    }
  }
}

function renderDPTable(dp, W, n) {
  let html = "<table>";

  html += "<tr>";

  html += "<th>i / w</th>";

  for (let w = 0; w <= W; w++) {
    html += `<th>${w}</th>`;
  }

  html += "</tr>";

  for (let i = 0; i <= n; i++) {
    html += "<tr>";

    html += `<th>${i}</th>`;

    for (let w = 0; w <= W; w++) {
      html += `
                <td id="cell-${i}-${w}">
                    ${dp[i][w]}
                </td>
            `;
    }

    html += "</tr>";
  }

  html += "</table>";

  document.getElementById("dpTable").innerHTML = html;
}

function updateCell(i, j, value) {
  document.getElementById(`cell-${i}-${j}`).innerText = value;
}

function highlightCell(i, j) {
  document
    .querySelectorAll("td")
    .forEach((td) => td.classList.remove("active-cell"));

  const cell = document.getElementById(`cell-${i}-${j}`);

  if (cell) {
    cell.classList.add("active-cell");
  }
}

function highlightBestNode(node) {
  if (currentBestNode) {
    currentBestNode.classList.remove("tree-best");
  }

  currentBestNode = node;
  currentBestNode.classList.add("tree-best");
}

async function dynamicProgramming(weights, values, W, n) {
  const dp = Array.from({ length: n + 1 }, () => Array(W + 1).fill(0));

  renderDPTable(dp, W, n);

  for (let i = 1; i <= n; i++) {
    for (let w = 0; w <= W; w++) {
      await checkState();

      highlightCell(i, w);

      if (weights[i - 1] <= w) {
        dp[i][w] = Math.max(
          values[i - 1] + dp[i - 1][w - weights[i - 1]],

          dp[i - 1][w],
        );
      } else {
        dp[i][w] = dp[i - 1][w];
      }

      updateCell(i, w, dp[i][w]);

      await sleep(animationSpeed);
    }
  }

  let selected = [];
  let totalWeight = 0;

  let w = W;

  for (let i = n; i > 0; i--) {
    if (dp[i][w] !== dp[i - 1][w]) {
      selected.push(i);

      totalWeight += weights[i - 1];

      document.getElementById(`cell-${i}-${w}`).classList.add("selected-cell");

      w -= weights[i - 1];

      await sleep(animationSpeed);
    }
  }

  selected.reverse();

  updateResults(dp[n][W], selected, totalWeight);
}

async function greedyMethod(weights, values, W, n) {
  const container = document.getElementById("treeContainer");

  container.innerHTML = "";

  const items = [];

  for (let i = 0; i < n; i++) {
    items.push({
      id: i + 1,
      weight: weights[i],
      value: values[i],
      ratio: values[i] / weights[i],
    });
  }

  items.sort((a, b) => b.ratio - a.ratio);

  let currentWeight = 0;
  let currentValue = 0;
  let selected = [];

  for (let item of items) {
    await checkState();

    const node = document.createElement("div");

    node.className = "tree-node tree-active";

    node.innerHTML = `
            <strong>Предмет ${item.id}</strong><br>
            Вага: ${item.weight}<br>
            Цінність: ${item.value}<br>
            Ефективність: ${item.ratio.toFixed(2)}
        `;

    container.appendChild(node);

    if (currentWeight + item.weight <= W) {
      currentWeight += item.weight;
      currentValue += item.value;

      selected.push(item.id);

      highlightBestNode(node);

      updateResults(currentValue, selected, currentWeight);
    }

    await sleep(animationSpeed);
  }
}

async function recursiveVisualization(weights, values, W, n) {
  const container = document.getElementById("treeContainer");

  container.innerHTML = "";

  let bestValue = 0;
  let bestItems = [];
  let bestWeight = 0;

  async function solve(index, remaining, currentValue, path, currentWeight) {
    await checkState();

    const node = document.createElement("div");

    node.className = "tree-node tree-active";

    node.innerHTML = `
            Рівень рекурсії: ${index}<br>
            Залишок місця: ${remaining}<br>
            Цінність: ${currentValue}<br>
            Обрані предмети: [${path.join(", ")}]
        `;

    container.appendChild(node);

    if (currentValue > bestValue) {
      bestValue = currentValue;
      bestItems = [...path];
      bestWeight = currentWeight;

      highlightBestNode(node);

      updateResults(bestValue, bestItems, bestWeight);
    }

    await sleep(animationSpeed);

    if (index >= n || remaining <= 0) {
      return;
    }

    await solve(index + 1, remaining, currentValue, path, currentWeight);

    if (weights[index] <= remaining) {
      path.push(index + 1);

      await solve(
        index + 1,
        remaining - weights[index],
        currentValue + values[index],
        path,
        currentWeight + weights[index],
      );

      path.pop();
    }
  }

  await solve(0, W, 0, [], 0);
}

async function bruteForce(weights, values, W, n) {
  if (n > 15) {
    alert("Brute Force дозволено максимум для 15 предметів!");

    return;
  }

  const container = document.getElementById("treeContainer");

  container.innerHTML = "";

  let bestValue = 0;
  let bestItems = [];
  let bestWeight = 0;

  const total = 1 << n;

  for (let mask = 0; mask < total; mask++) {
    await checkState();

    let weight = 0;
    let value = 0;
    let selected = [];

    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        weight += weights[i];
        value += values[i];

        selected.push(i + 1);
      }
    }

    const node = document.createElement("div");

    node.className = "tree-node tree-active";

    node.innerHTML = `
            Комбінація: [${selected.join(", ")}]<br>
            Вага: ${weight}<br>
            Цінність: ${value}
        `;

    container.appendChild(node);

    if (weight <= W && value > bestValue) {
      bestValue = value;
      bestItems = [...selected];
      bestWeight = weight;

      highlightBestNode(node);

      updateResults(bestValue, bestItems, bestWeight);
    }

    await sleep(animationSpeed);
  }
}

async function branchAndBound(weights, values, W, n) {
  const container = document.getElementById("treeContainer");

  container.innerHTML = "";

  let bestValue = 0;
  let bestItems = [];
  let bestWeight = 0;

  function upperBound(index, value) {
    let bound = value;

    for (let i = index; i < n; i++) {
      bound += values[i];
    }

    return bound;
  }

  async function dfs(index, weight, value, path) {
    await checkState();

    if (weight > W) {
      return;
    }

    if (upperBound(index, value) < bestValue) {
      return;
    }

    const node = document.createElement("div");

    node.className = "tree-node tree-active";

    node.innerHTML = `
            Рівень: ${index}<br>
            Вага: ${weight}<br>
            Цінність: ${value}<br>
            Предмети: [${path.join(", ")}]
        `;

    container.appendChild(node);

    if (value > bestValue) {
      bestValue = value;
      bestItems = [...path];
      bestWeight = weight;

      highlightBestNode(node);

      updateResults(bestValue, bestItems, bestWeight);
    }

    await sleep(animationSpeed);

    if (index >= n) {
      return;
    }

    path.push(index + 1);

    await dfs(index + 1, weight + weights[index], value + values[index], path);

    path.pop();

    await dfs(index + 1, weight, value, path);
  }

  await dfs(0, 0, 0, []);
}
