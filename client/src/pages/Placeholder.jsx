// Temporary page used for routes whose feature isn't built yet.
// Each route gets swapped for its real page as that feature is built.
export default function Placeholder({ title }) {
  return (
    <section>
      <h1>{title}</h1>
      <p>This page is coming in a later step of the build.</p>
    </section>
  )
}
