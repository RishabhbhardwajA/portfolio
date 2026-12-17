const searchArray = document.querySelector("#search-array");
const searchCells = Array.from(searchArray.children);
const searchValues = searchCells.map(cell => Number(cell.textContent));
const searchStatus = document.querySelector("#search-status");
const nextStep = document.querySelector("#step-search");
const resetSearch = document.querySelector("#reset-search");
const target = 18;
let low = 0;
let high = searchValues.length - 1;

nextStep.closest(".lab-controls").hidden = false;
nextStep.addEventListener("click", () => {
  const middle = Math.floor((low + high) / 2);
  const value = searchValues[middle];
  const found = value === target;

  searchCells.forEach((cell, index) => {
    cell.classList.toggle("outside", index < low || index > high);
    cell.classList.toggle("active", index === middle && !found);
    cell.classList.toggle("found", index === middle && found);
  });

  if (found) {
    searchStatus.textContent = "Found 18 at index " + middle + " (position " + (middle + 1) + ").";
    nextStep.disabled = true;
  } else if (value < target) {
    searchStatus.textContent = value + " is less than 18. Search the right half.";
    low = middle + 1;
  } else {
    searchStatus.textContent = value + " is greater than 18. Search the left half.";
    high = middle - 1;
  }
});

resetSearch.addEventListener("click", () => {
  low = 0;
  high = searchValues.length - 1;
  searchCells.forEach(cell => cell.classList.remove("outside", "active", "found"));
  searchStatus.textContent = "Search for 18 in the sorted array.";
  nextStep.disabled = false;
});

const canvas = document.querySelector("#hero-art");
const context = canvas.getContext("2d");
if (context) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const visual = canvas.parentElement;
  const ringCount = 112;
  const strandCount = 12;
  const fullTurn = Math.PI * 2;
  let width = 0;
  let height = 0;
  let visible = true;
  let frame = 0;
  let lastDraw = -Infinity;
  let rotation = .82;
  let tilt = -.52;
  let pointerX = 0;
  let pointerY = 0;

  const mesh = Array.from({length: ringCount}, (_, ring) => {
    const angle = ring * fullTurn / ringCount;
    const u = 2 * angle;
    const v = 3 * angle;
    return Array.from({length: strandCount}, (_, strand) => {
      const crossSection = strand * fullTurn / strandCount;
      const radius = .23;
      const radial = 1 + .39 * Math.cos(v) + radius * Math.cos(v + crossSection);
      return [
        radial * Math.cos(u),
        radial * Math.sin(u),
        .62 * Math.sin(v) + radius * Math.sin(v + crossSection)
      ];
    });
  });

  function draw() {
    context.clearRect(0, 0, width, height);
    const radius = Math.min(width * .27, height * .265);
    const centerX = width / 2;
    const centerY = height / 2;

    context.strokeStyle = "#b181fc30";
    context.lineWidth = 1;
    context.beginPath();
    context.ellipse(centerX, centerY, radius * 1.85, radius * 1.55, -.22, 0, fullTurn);
    context.stroke();
    context.setLineDash([2, 6]);
    context.beginPath();
    context.ellipse(centerX, centerY, radius * 2.04, radius * 1.68, -.22, 0, fullTurn);
    context.stroke();
    context.setLineDash([]);

    const yawCos = Math.cos(rotation);
    const yawSin = Math.sin(rotation);
    const tiltCos = Math.cos(tilt);
    const tiltSin = Math.sin(tilt);
    const projected = mesh.map(ring => ring.map(([x, y, z]) => {
      const side = x * yawCos + z * yawSin;
      const depth = z * yawCos - x * yawSin;
      const vertical = y * tiltCos - depth * tiltSin;
      const cameraDepth = y * tiltSin + depth * tiltCos;
      const perspective = 4.6 / (4.6 - cameraDepth);
      return [
        centerX + side * radius * perspective,
        centerY + vertical * radius * perspective,
        cameraDepth
      ];
    }));

    const edges = [];
    projected.forEach((ring, ringIndex) => {
      const following = projected[(ringIndex + 1) % ringCount];
      ring.forEach((point, strand) => {
        edges.push([point, following[strand], strand === 0 || strand === 6]);
        if (ringIndex % 2 === 0) {
          edges.push([point, ring[(strand + 1) % strandCount], false]);
        }
      });
    });
    edges.sort((a, b) => a[0][2] + a[1][2] - b[0][2] - b[1][2]);
    edges.forEach(([start, end, bright]) => {
      const light = Math.max(0, Math.min(1, (start[2] + end[2] + 3) / 6));
      const tint = Math.round(101 + 131 * light);
      const alpha = bright ? .4 + light * .6 : .14 + light * .63;
      context.strokeStyle = "rgba(" + tint + "," + Math.round(tint * .73) + ",255," + alpha + ")";
      context.lineWidth = bright ? 1.75 : .8;
      context.beginPath();
      context.moveTo(start[0], start[1]);
      context.lineTo(end[0], end[1]);
      context.stroke();
    });

    const stars = [[.17, .27, 1.5], [.77, .24, 1], [.82, .69, 2], [.19, .72, 1], [.62, .82, 1.5], [.35, .18, 1], [.57, .14, 1.3]];
    context.fillStyle = "#d6bbff";
    stars.forEach(([x, y, size]) => {
      context.beginPath();
      context.arc(x * width, y * height, size, 0, fullTurn);
      context.fill();
    });
  }

  function resize() {
    ({width, height} = canvas.getBoundingClientRect());
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }

  function animate(now) {
    frame = 0;
    if (!visible || motion.matches) return;
    if (now - lastDraw > 33) {
      rotation = .82 + now * .00014 + pointerX * .16;
      tilt += (-.52 + pointerY * .24 - tilt) * .09;
      draw();
      lastDraw = now;
    }
    frame = requestAnimationFrame(animate);
  }

  function syncAnimation() {
    if (frame) cancelAnimationFrame(frame);
    frame = visible && !motion.matches ? requestAnimationFrame(animate) : 0;
  }

  visual.addEventListener("pointermove", event => {
    const bounds = visual.getBoundingClientRect();
    pointerX = (event.clientX - bounds.left) / bounds.width * 2 - 1;
    pointerY = (event.clientY - bounds.top) / bounds.height * 2 - 1;
  });
  visual.addEventListener("pointerleave", () => {
    pointerX = 0;
    pointerY = 0;
  });
  new ResizeObserver(resize).observe(visual);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncAnimation();
  }).observe(visual);
  motion.addEventListener("change", syncAnimation);
}
