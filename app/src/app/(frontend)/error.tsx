'use client'
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (<article className="error-page" role="alert">
    <h1>Something went wrong</h1>
    <p>Sorry, this page could not load. Please try again; if you were filling in a form, you may need to re-enter it.</p>
    <p><button type="button" className="btn" onClick={reset}>Try again</button> <a href="/">Home page</a></p>
  </article>)
}
