module.exports = {
  devIndicators: false,
  async headers() {
    // Vercel's default inline filename overrides the anchor’s download name.
    return ['bug-process', 'pokelm'].map((piece) => ({
      source: `/pair/swap/${piece}.png`,
      headers: [
        { key: 'Content-Disposition', value: `inline; filename="Andy-Cumine-${piece}-stamp.png"` },
      ],
    }));
  },
  compiler: {
    // ssr and displayName are configured by default
    styledComponents: true,
  },
};
