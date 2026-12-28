// Use the same GA4 property as the author's CV and AICC Bench, only on the live site.
(() => {
  'use strict'
  if (location.origin !== 'https://sunggukcha.github.io' ||
      !['/tickcua/', '/tickcua/index.html'].includes(location.pathname) ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return
  const id = 'G-7VG8HLWH7D'
  window.dataLayer = window.dataLayer || []
  window.gtag = function () { window.dataLayer.push(arguments) }
  window.gtag('js', new Date())
  window.gtag('config', id, {
    page_location: 'https://sunggukcha.github.io/tickcua/',
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  })
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
  document.head.appendChild(script)
})()
