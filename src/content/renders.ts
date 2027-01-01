/* 3D render URLs (public/products/tetrobot-renders/).
   Its own file with no imports on purpose: catalog.ts and docs.ts both call
   it while they load. When docs.ts imported it from catalog.ts instead, the
   production bundle crashed on load (blank page, React "useState of null").
   Relative imports only — the build imports this file too. */

const R = '/products/tetrobot-renders/'

/**
 * Renders that were replaced under the same file name after they went live,
 * with how many times. Images are cached by browsers, so a replaced file only
 * shows up for returning visitors if its URL changes: bump the number here
 * whenever you re-render a file that is already on the site.
 */
const rerenders: Readonly<Record<string, number>> = {
  'kit-large-box.jpg': 2,
  'kit-large-box-top.jpg': 2,
  'kit-small-box.jpg': 2,
  'kit-small-box-top.jpg': 2,
  'mecanum-rover-front.jpg': 2,
  'mecanum-rover-side.jpg': 2,
  'mecanum-rover-top.jpg': 2,
  'parts/camera-light-tip-front.jpg': 3,
  'parts/camera-light-tip-top.jpg': 3,
}

/** Is this picture a 3D render? Every place that shows one puts a "Render" label on it. */
export const isRender = (src: string) => src.startsWith(R)

/** URL of a render in public/products/tetrobot-renders/, versioned if it was re-rendered. */
export const renderSrc = (file: string) => R + file + (rerenders[file] ? `?v=${rerenders[file]}` : '')
