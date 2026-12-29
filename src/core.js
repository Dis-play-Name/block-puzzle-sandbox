const api = {
  info: renderer.info,
  valid(p, seam) {
    if (
      !seam ||
      G.cut?.mode !== 'aim' ||
      G.cut.p !== p ||
      p.state !== 'cutspot' ||
      !p.canCut ||
      !G.pieces.includes(p)
    )
      return false;
    const { axis, k } = seam;
    if (!['v', 'h'].includes(axis) || !Number.isInteger(k) || k < 1 || k >= (axis === 'v' ? p.w : p.h))
      return false;
    const parts = partsFor(p.cells, axis, k),
      a = parts.flatMap((t) => t.cells.map(([x, y]) => [x + t.x0, y + t.y0].join()));
    const keys = new Set(a);
    return (
      parts.length > 1 &&
      parts.every((t) => t.cells.length) &&
      keys.size === a.length &&
      keys.size === p.cells.length &&
      p.cells.every((c) => keys.has(c.join()))
    );
  },
  conserve(parent, children) {
    if (children.reduce((n, c) => n + c.cells.length, 0) !== parent.cells.length)
      throw Error('Cell mismatch');
  },
};
