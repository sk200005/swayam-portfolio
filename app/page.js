'use client'

import Profiles from './Profiles'
import Script from 'next/script'
import { MARKUP } from './portfolioMarkup'

const App = () => {
  return (
    <>
      <div id="portfolio-root" dangerouslySetInnerHTML={{ __html: MARKUP }} />
      <Profiles />
      <Script src="/portfolio.js" strategy="afterInteractive" />
    </>
  )
}

export default App
