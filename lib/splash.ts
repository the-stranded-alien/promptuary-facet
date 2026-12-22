/** iPhone and iPad screens: width and height in points, and pixels per point. iOS shows a picture of exactly this size while the app opens. */
export const SCREENS: readonly [number, number, number][] = [
  [375, 667, 2], [375, 812, 3], [390, 844, 3], [393, 852, 3], [402, 874, 3], [414, 896, 2], [414, 896, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3],
  [744, 1133, 2], [810, 1080, 2], [820, 1180, 2], [834, 1194, 2], [1024, 1366, 2],
];
export const splashName = ([w, h, r]: readonly [number, number, number]) => `${w * r}x${h * r}.png`;
export const startupImages = SCREENS.map((s) => ({ url: `/splash/${splashName(s)}`, media: `(device-width: ${s[0]}px) and (device-height: ${s[1]}px) and (-webkit-device-pixel-ratio: ${s[2]}) and (orientation: portrait)` }));
