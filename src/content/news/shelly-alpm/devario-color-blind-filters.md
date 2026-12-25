---
title: "Color Blind Filters Arrive in Devario"
description: "Compositor-level color blind filters are now in Devario, and we share our plans for accessibility, community support, and secure boot."
pubDate: "Sun, 13 Dec 2026 06:58:55 GMT"
---

With the first release of [Devario](https://www.seafoam-labs.org/devario/overview/) we set out to make Linux more accessible and easier to use, while we have just started on this effort. I wanted to take a moment and set forth some of the goals we have for accessibility and ease of use over the next few months. The release of Devario was a great first step but we don't think it goes nearly far enough, and the first part of those goals has arrived today, that being [compositor](https://www.seafoam-labs.org/aqueous/overview/) level color blind filters to allow color blind users to see color differences more clearly and not have to rely on color vision deficiency (CVD) tools.

<a href="/images/news/devario-color-blind/hero-off-on.png" target="_blank" rel="noopener"><img src="/images/news/devario-color-blind/hero-off-on.png" alt="Pearl Settings and Shelly floating over the Devario desktop, side by side: colorblind filter off on the left, tritanopia filter at full strength on the right. Purple accents turn pink and mauve, greens turn teal, and blue icons pale on the right while neutral grays stay unchanged."></a>

_The same desktop with the filter off (left) and the tritanopia correction at full strength (right). Neutral grays are untouched; hues that blue-yellow color blindness confuses are remapped into distinguishable ones._

<a href="/images/news/devario-color-blind/diff-off-on.png" target="_blank" rel="noopener"><img src="/images/news/devario-color-blind/diff-off-on.png" alt="git diff in kitty showing red removed lines and green added lines, side by side with the filter off on the left and the deuteranopia filter on on the right. Reds shift toward magenta and mint greens become purer green while neutral text is unchanged."></a>

_A git diff of the filter configuration itself: the correction remaps the red/green diff colors while leaving neutral text alone._

These modes can be accessed in the settings panel above in [Pearl](https://www.seafoam-labs.org/pearl/overview/) to quickly change your color blind filter mode. For those users that don't want the full desktop experience, we also offer a window manager mode that applies the same filters but without the desktop environment. These settings can be configured in the [`wm.toml`](https://www.seafoam-labs.org/aqueous/docs/toml/wm/) file.

<a href="/images/news/devario-color-blind/controls.png" target="_blank" rel="noopener"><img src="/images/news/devario-color-blind/controls.png" alt="Pearl's Window appearance page scrolled to the Colorblind filter group, showing the mode dropdown set to Off and the Colorblind filter strength stepper at 1.000."></a>

_The Colorblind filter group lives in Pearl under Window appearance, with a mode dropdown and a strength control from 0 to 1._

Our goal for the start of next year is to bring in three major accessibility features to Devario; full native screen reader support baked into the operating system, keyboard navigation support so the core operating system can be navigated using only the keyboard, and on screen keyboard support so users can type without a physical keyboard. In addition we have planned further minor features such as magnification support and improvements to our high contrast mode. We believe that computers should be accessible to everyone, and we are committed to making Devario the best platform for that.

Because our belief in general user accessibility is so important to us I would also like to announce we also will be releasing support tools that will allow users to request support from the Devario team and community in our [Fluxer](http://fluxer.gg/seafoam-labs) without having to leave the Devario environment. This means if someone uses our operating system and encounters an issue, they can simply request support from the community without having to join fluxer and leave the comfort of the tools they are already using. Users can expect this tool to show up in the Devario environment in the next few weeks as we finalize the implementation and testing.

One last thing to note, within the next few months users can look forward to not needing to disable secure boot as we will be starting the process of acquiring secure boot keys.
