/* Renders an SVG string from our own art kit (never user input). */
export function Svg({ html, className }: { html: string; className?: string }) {
  return <div className={className} aria-hidden dangerouslySetInnerHTML={{ __html: html }} />;
}
