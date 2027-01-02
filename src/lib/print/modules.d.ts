declare module 'occt-import-js' {
  type Read = (content: Uint8Array, params: object | null) => unknown
  const init: (options?: { locateFile?: (path: string) => string }) => Promise<{ ReadStepFile: Read; ReadIgesFile: Read; ReadBrepFile: Read }>
  export default init
}
