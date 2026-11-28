/** A file the bundler copies next to the app and answers with its address (Vite's `?url`). */
declare module '*?url' {
  const url: string;
  export default url;
}
