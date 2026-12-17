// Die gezeichnete Szene bleibt auch ohne Animation vollständig sichtbar.
function animatePanorama(panorama) {
  const birds = panorama.querySelectorAll(".birds path");
  const jets = panorama.querySelector(".jets");
  const glints = panorama.querySelector(".glints");
  const drops = panorama.querySelector(".drops");
  const ripples = panorama.querySelector(".ripples");
  const reflections = panorama.querySelector(".reflections");
  const skyline = panorama.querySelector(".skyline");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const { sin, abs, sqrt, min } = Math;
  const turn = Math.PI * 2;

  // „xMidYMax slice“ schneidet je nach Display unterschiedlich viel vom SVG ab.
  const view = skyline.viewBox.baseVal;
  const center = view.x + view.width / 2;
  let visibleWidth;
  function measureSky() {
    const { width, height } = skyline.getBoundingClientRect();
    visibleWidth = min(view.width, view.height * width / height);
  }
  measureSky();
  window.addEventListener("resize", measureSky);

  // Zwei Gruppen fliegen in unterschiedlicher Höhe hinter den Dächern vorbei.
  const flightSpeed = .875;
  // Abstand zum ersten Vogel, Höhenversatz, Größe, Flügelschläge pro Sekunde bei Normaltempo.
  const formation = [
    [0, 0, 1, 1.1], [-31, 10, .81, 1.22], [-58, -6, .69, 1.3],
    [0, 0, .74, 1.17], [31, -8, .64, 1.35]
  ];

  function fly(time) {
    birds.forEach((bird, i) => {
      const [dx, dy, size, speed] = formation[i];
      const near = i < 3;
      const progress = (time / 40 + (near ? .42 : 0)) % 1;
      const phase = turn * progress;
      // Erst wenn auch der letzte Flügel das Bild verlassen hat, beginnt der nächste Flug.
      const edge = visibleWidth / 2 + 24;
      const distance = (2 * edge + (near ? 58 : 31)) * progress;
      const x = center + (near ? distance - edge : edge - distance) + dx;
      const height = near ? 41 + 8 * sin(phase * 2 - 1.42) : 24 + 4 * sin(phase + 1);

      // Durchgehender Schlag mit leicht wechselndem Takt und nachlaufenden Flügelspitzen.
      const rhythm = time * (1.45 + i * .06) + i * 2.3;
      const beat = turn * speed * time + i * 1.8 + .5 * sin(rhythm);
      const lift = sin(beat);
      const tip = -3.2 - 7.5 * lift;
      const bend = -4 - 3.7 * sin(beat + .64);
      const span = 11.6 - 2.4 * abs(lift);
      const bank = 8 * sin(time * 1.1 + i) + 3 * sin(phase * 3);
      const left = x + 5 * sin(rhythm * .49);
      const top = height + dy + 3 * sin(rhythm * .7) + .85 * lift;
      bird.setAttribute("transform", `translate(${left} ${top}) rotate(${bank}) scale(${size})`);
      bird.setAttribute("d", `M${-span} ${tip}Q-4 ${bend} 0 1.5Q4 ${bend - .6} ${span} ${tip - .9}`);
    });
  }

  // Austritt, Auftreffpunkt und Scheitelhöhe der vier Wasserbögen je Seite.
  const arcs = [
    [1, -35, 18, -35, 75], [2, -14, 46, -10, 64],
    [4, -13, 66, -10, 50], [8, -12, 81, -10, 37]
  ];

  function spray(time) {
    const height = 84 + 3.8 * sin(time * 2.2) + 1.5 * sin(time * 4.7);
    let streams = `M0 -35Q-2 -69 0 ${-height}`;
    const rise = (time / .83) % 1;
    const crest = -height + (height - 35) * (1 - rise) ** 2;
    let light = `M${-4 * rise * (1 - rise)} ${crest}v${5 * (1 - rise)}`;
    let beads = "";
    let waves = "";
    let shimmer = "";

    for (const side of [-1, 1]) {
      // Tropfen lösen sich oben von der Mittelfontäne und fallen in die Schale.
      for (let i = 0; i < 3; i++) {
        const t = (time / (1.04 + .07 * i + .05 * side) + i / 3 + side * .24 + 1) % 1;
        const x = side * (1 + t * (10 + 3 * i));
        const y = -height - 47 * t + (height + 12) * t * t;
        beads += `M${x} ${y}l${side * .55} ${4 * t - 1}`;
      }

      arcs.forEach(([start, base, end, pool, peak], i) => {
        const offset = i * 1.71 + side * .53;
        const reach = end + 1.6 * sin(2 * time + offset);
        const apex = -peak - 2.6 * sin(time * 2.2 + offset) - sin(time * 4.1 + i);
        const control = apex - sqrt((base - apex) * (pool - apex));
        streams += `M${side * start} ${base}Q${side * (start + reach) / 2} ${control} ${side * reach} ${pool}`;

        // Lichtreflexe folgen derselben Parabel. In Scheitelnähe werden sie
        // langsamer, auf dem Weg ins Becken ziehen sie längere Spuren.
        function point(t) {
          const x = start + (reach - start) * t;
          const y = base * (1 - t) ** 2 + 2 * control * t * (1 - t) + pool * t * t;
          return `${side * x} ${y}`;
        }
        const cycle = time / (1.4 - .12 * i) + offset + 1;
        for (const delay of [0, .5, .76]) {
          const t = (cycle + delay) % 1;
          light += `M${point(t)}L${point(min(1, t + (delay ? .024 : .053)))}`;
        }

        if (i === 0) return;
        // Vom Rand der beiden hohen Bögen lösen sich kleinere Tropfen.
        if (i < 3) {
          const fall = (cycle + .27) % 1;
          if (fall < .65) {
            const u = fall / .65;
            const x = (start + reach) / 2 + u * ((reach - start) / 2 + 5);
            const y = apex - 20 * u + (pool - apex + 20) * u * u;
            beads += `M${side * x} ${y}l${side * .7} ${3 * u - .5}`;
          }
        }

        // Am Beckenrand springen einzelne Spritzer hoch und kleine Ringe laufen aus.
        const t = (cycle * 2) % 1;
        const hit = side * reach;
        const splash = 4 * t * (1 - t);
        beads += `M${hit + side * 6 * t} ${pool - (9 - i) * splash}l${side * .5} ${2 * t - 1}`;
        const radius = (2 + 8 * t) * sin(t * Math.PI);
        waves += `M${hit - radius} ${pool}q${radius} ${-2.8 * splash} ${2 * radius} 0`;
      });

      const drift = side * (38 + 11 * sin(time * 1.7 + side));
      shimmer += `M${drift} 11h${side * (12 + 8 * sin(time * 3.1))}`;
      shimmer += `M${drift / 2} 19h${side * (9 + 6 * sin(time * 2.6 + side))}`;
    }
    jets.setAttribute("d", streams);
    glints.setAttribute("d", light);
    drops.setAttribute("d", beads);
    ripples.setAttribute("d", waves);
    reflections.setAttribute("d", shimmer);
  }

  let visible = false;
  let frame;
  let previous;
  let elapsed = 0;
  function draw(now) {
    if (previous !== undefined) elapsed += min(now - previous, 80) / 1000;
    previous = now;
    fly(elapsed * flightSpeed);
    spray(elapsed);
    frame = requestAnimationFrame(draw);
  }

  function update() {
    if (visible && !reduced.matches && !document.hidden) {
      if (frame === undefined) frame = requestAnimationFrame(draw);
    } else {
      cancelAnimationFrame(frame);
      frame = previous = undefined;
    }
  }

  reduced.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(panorama);
}

if ("IntersectionObserver" in window) animatePanorama(document.querySelector(".panorama"));
