'use client'
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (<article className="error-page" role="alert">
    <h1>Something went wrong</h1>
    <p>Sorry, this page could not load. Nothing you entered has been lost from your account. Please try again.</p>
    <p><button type="button" className="btn" onClick={reset}>Try again</button> <a href="/">Home page</a></p>
  </article>)
}
