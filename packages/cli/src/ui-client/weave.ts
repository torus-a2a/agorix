export function drawWeave() {
	const canvas = document.querySelector<HTMLCanvasElement>("#weave");
	if (!canvas) return;
	const { width: w, height: h } = canvas.getBoundingClientRect();
	const scale = Math.min(w / 365, h / 270),
		dpr = Math.min(devicePixelRatio || 1, 2);
	canvas.width = w * dpr;
	canvas.height = h * dpr;
	const c = canvas.getContext("2d");
	if (!c) return;
	c.scale(dpr, dpr);
	c.translate(w * 0.49, h * 0.49);
	c.scale(scale, scale);
	const { sin, cos, PI } = Math,
		T = 2 * PI;
	c.fillStyle = "#55897f30";
	for (let x = -168; x < 178; x += 15) for (let y = -122; y < 134; y += 15) c.fillRect(x, y, 1.1, 1.1);
	c.save();
	c.translate(2, 105);
	c.scale(1, 0.115);
	const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 118);
	shadow.addColorStop(0, "#33746c45");
	shadow.addColorStop(1, "#448b7f00");
	c.fillStyle = shadow;
	c.fillRect(-130, -130, 260, 260);
	c.restore();
	const path = (t: number) => {
		const x = sin(t) + 2 * sin(2 * t),
			y = cos(t) - 2 * cos(2 * t),
			z = -sin(3 * t);
		return [x * 42 + y * 9 + z * 8, y * 29 - x * 9 + z * 12 + 1, z * 45 - y * 7];
	};
	const strokes: [number[], number[], number, string][] = [];
	for (let j = 0; j < 48; j++) {
		let prev;
		for (let i = 0; i <= 490; i++) {
			const t = (i * T) / 490,
				p = path(t),
				q = path(t + 0.001),
				a = Math.atan2(q[1] - p[1], q[0] - p[0]);
			const b = (j * T) / 48 + t * 2,
				rad = 22 + 3 * sin(t * 3),
				offset = rad * cos(b);
			const pt = [p[0] - sin(a) * offset, p[1] + cos(a) * offset, p[2] + rad * sin(b)];
			const lit = 0.5 + 0.5 * cos(b - 0.6 + 0.56 * cos(a)),
				turq = 0.5 + 0.5 * sin(t * 2 + 0.5);
			const color =
				"hsl(" + (164 + turq * 21) + " " + (55 + lit * 23) + "% " + (17 + lit * 27 + turq * 9) + "%)";
			if (prev) strokes.push([prev, pt, pt[2], color]);
			prev = pt;
		}
	}
	strokes.sort((a, b) => a[2] - b[2]);
	c.lineWidth = 0.94;
	c.lineCap = "round";
	for (const [a, b, z, color] of strokes) {
		c.strokeStyle = color;
		c.beginPath();
		c.moveTo(a[0], a[1]);
		c.lineTo(b[0], b[1]);
		c.stroke();
	}
}
