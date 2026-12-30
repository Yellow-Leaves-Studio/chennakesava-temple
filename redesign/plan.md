# Temple website: how it should work

Direction agreed 30 December 2026. Desktop website first. This covers people, tasks, pages and rules. Looks come after you approve it.

Starting fresh: nothing is carried over from the old site except `.github/workflows/deploy.yml`.

## 1. What the site is for

**Help someone visit the temple at the right time, and understand what they are seeing.**

If a feature does neither, it stays out.

## 2. Who comes, and what they need

These are informed guesses. I found no published study of temple website users. Museum studies are the closest evidence, and there the most common reason to open the website is [planning a visit](https://link.springer.com/article/10.1007/s00799-018-0248-8). Section 9 says how we check this with real people.

| Person | What they would say | What must work |
|---|---|---|
| Local devotee | "I need to know if I can go now, so I don't make a wasted trip." | Today's hours, today's special events |
| Family travelling in | "I need to plan the day, so my parents aren't left waiting outside." | Hours on a chosen date, route, midday closing, steps and queues |
| Festival visitor | "I need to know which day the chariot is, so I can book leave." | Confirmed dates, day-by-day programme |
| Devotee living away | "I want to feel close to our temple and show my children." | Story, photos, Telugu and English |
| Curious reader | "I want to know what is true about this place." | History with sources |

## 3. The tasks, in order

The order decides what gets space on the home page.

1. Can I go now, or on the day I plan to?
2. How do I get there?
3. What is happening, and when is the next festival?
4. What should I know before I go? (dress, footwear, phones, elders)
5. What is the story of this temple?

**Goal for tasks 1 to 3:** answered on the home page without scrolling on a laptop.

## 4. Pages: three ways to organise it

| | A. Four pages | B. One page | C. By visitor |
|---|---|---|---|
| **Menu** | Visit, Festivals, History, About | Jump links down one page | Visiting soon, Planning a trip, Learning |
| **Good** | Plain words people already know. Each page can be found in search and shared | Least to build and maintain | Feels personal |
| **Bad** | Four pages to keep tidy | Gets long. Hard to share one festival | People fit more than one group, and must choose before getting an answer |

**My pick: A.** It holds every task, and there is room to grow without changing the menu.

- **Home:** answers tasks 1 to 3, then leads into the rest
- **Visit:** hours for the week, special days, route, what to bring, help for elders
- **Festivals:** the year in order. Big festivals such as Brahmotsavam get their own page
- **History:** the story, the tower, the inscriptions, the winter sunlight
- **About:** who made this site, where facts come from, how to report a mistake

## 5. Home page, top to bottom

1. **Name of the temple and the town.** Says at once which temple this is. There are many Chennakesava temples.
2. **Today:** open or closed, the hours, and anything unusual today.
3. **Directions:** one link that opens the map.
4. **Next festival:** name and date, or "date not announced yet".
5. **One real photo** of the temple, so people know they are in the right place.
6. **A short piece of the story,** leading to History.
7. **Who made the site,** stated plainly.

Not included: a welcome message, a sliding carousel, pop-ups, background music, a visitor counter.

## 6. How the important parts behave

### Hours

Sources disagree about midday. Some list 6 AM to 8:30 PM without a break. [One visitor account](https://utkrshtabharat.blogspot.com/2025/04/chennakesava-temple-markapur.html) says it closes from 12 to 5 every day.

| Situation | What the site says |
|---|---|
| Morning or evening hours | "Open now, until 12:00" |
| Less than 30 minutes left | "Closing soon, at 8:30 PM" |
| 12 to 5, not confirmed | "May be closed until 5:00 PM" and why |
| Night | "Closed. Opens 6:00 AM tomorrow" |
| Festival or special day | That day's hours and the reason, in place of the normal ones |
| Status cannot load | The plain weekly hours, always present on the page |

- Always the temple's local time, labelled as India time for people abroad.
- Shows when the hours were last checked, and by whom.
- Once someone photographs the timings board, the "may be closed" state goes away.

### Festivals

| Situation | What the site says |
|---|---|
| Date not announced | "Usually in April. Date not announced yet" |
| Date confirmed | Weekday and full date, add to calendar |
| During the festival | "Today:" with that day's event first, on Home too |
| Finished | Moves to past festivals by itself |

A past date can never appear as "next". No date is copied from one year to the next.

### History

Where sources disagree, the page says so and names them. Example: accounts give both 1837 and 1929 for the upper tower.

### Language: three ways

| | Good | Bad |
|---|---|---|
| **Both, full** | Serves the town and families abroad | Every change is written twice |
| **Both, partly:** Home, Visit and Festivals in both, History in English at first | Covers the urgent tasks sooner | Telugu readers wait for the story |
| **English only** | Least work | Shuts out many local devotees |

**My pick: start with "both, partly", then finish History.** In the Kantar and IAMAI report, [57% of urban internet users prefer regional-language content](https://www.business-standard.com/india-news/india-s-internet-users-to-exceed-900-mn-in-2025-driven-by-indic-languages-125011600835_1.html).

- The switch is one visible link in the top right, written in its own language: "తెలుగు" or "English".
- It opens the same page in the other language, not the home page.

## 7. Four journeys to test

1. **Going now:** search, Home, see "Open now, until 12:00", open the map. *No more than one click.*
2. **Taking parents next Saturday:** Home, Visit, see Saturday's hours and the midday gap, read about steps and footwear, open the map.
3. **Coming for the chariot:** Home, next festival, see the date or "not announced yet", add to calendar.
4. **Showing the children:** a shared link opens History directly in Telugu or English, and it makes sense without visiting Home first.

## 8. Design rules the looks must follow

| Rule | From |
|---|---|
| Put top tasks in the upper middle of Home, and give the answer without a click where possible | [NN/g homepage guidelines](https://www.nngroup.com/articles/113-design-guidelines-homepage-usability/) |
| Keep the menu visible on desktop. Hidden menus are found less and slow people down | [NN/g navigation study](https://www.nngroup.com/articles/find-navigation-desktop-not-hamburger/) |
| No text over busy pictures. Use pictures to show real things | NN/g homepage guidelines |
| Plain labels, months spelled out, "last updated" dates | NN/g homepage guidelines |
| Hours, address, travel, access and events easy to find, with hours on Home | [Museums Galleries Scotland](https://museumsgalleriesscotland.org.uk/advice-article/top-tips-for-a-visitor-friendly-website) |
| Do less, and make it work for everyone, even at the cost of elegance | [GOV.UK design principles](https://www.gov.uk/guidance/government-design-principles) |
| Meet WCAG 2.2 AA: text contrast of at least 4.5 to 1, everything usable by keyboard, visible focus | [WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) |
| Click targets at least 24 by 24 px. We aim for 44 | [WCAG target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) |
| Lines under 80 characters, line spacing about 1.5 | [WCAG visual presentation](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) |
| Telugu needs more line height than English, because letters stack below the line. Test real words so nothing is cut off | [Telugu script notes, r12a](https://r12a.github.io/scripts/telu/te.html) |
| Few languages: show links, not a dropdown | [W3C language navigation](https://www.w3.org/International/questions/qa-navigation-select) |
| Main content visible within 2.5 seconds, response within 0.2 seconds, no jumping layout | [Web Vitals](https://web.dev/articles/vitals) |

My own additions: body text of at least 18 px for older readers, and Home still useful when printed or read without scripts.

"Desktop first" sets the order we design in. The site must still work on a phone before launch.

## 9. Check it before we design it

Talk to five people: two from the town, one who travels in, one elder, one living away. Fifteen minutes each.

1. Tell me about the last time you went, or wanted to go. What did you need to find out?
2. How did you find it out? Who did you ask?
3. What went wrong, or surprised you when you arrived?
4. How do you learn the festival dates?
5. Which language would you read this in?

Do not show them designs or ask which features they want. If their answers disagree with section 3, we change section 3.

## 10. What the site will not do

- **Take donations or bookings.** It has no authority to, and money in a temple's name attracts fraud.
- **Publish phone numbers or prices the temple has not confirmed.**
- **Look official.** Every page says it is made by devotees, not by the temple or the government.

## 11. Facts still needed

| Needed | Who can get it |
|---|---|
| Photo of the timings board, including midday | Someone local |
| 2027 Brahmotsavam and Rathotsavam dates | Temple office |
| Steps, ramps, queue for elders, parking, phone and camera rules | Someone local |
| Distance from the railway station | A map check |
| New photos. The 2013 one we can use is older than the new gopurams [reported in April 2026](https://www.etvbharat.com/te/spiritual/markapuram-chennakesava-swamy-brahmotsavam-garuda-seva-details-ten26040803555) | Someone local |
| A fluent Telugu reviewer | You |

## 12. Decisions

Agreed on 30 December 2026:

1. **Pages:** Home plus Visit, Festivals, History and About.
2. **Language:** Telugu and English for Home, Visit and Festivals first. History in Telugu later.
3. **Home layout:** number 8 in the wireframes (removed since; see git history), photo and story first: a thin strip of answers on top (hours, next festival, directions), then a large photo beside the temple's name and Marika's story, then three smaller photos.
4. **Look:** Festival silk (number 3 in the looks page (removed since; see git history)). Turmeric yellow, kumkum maroon and magenta, with a temple-saree border. Inner pages keep the bright header and border but use white behind long text.

Still open:

5. **Updates:** who enters festival dates and special hours each year? Until someone is named, the site falls back to "date not announced yet" by itself, so nothing goes stale.
6. **Checking:** who can we talk to from section 9? The wireframes are provisional until then.

## 13. Order of work from here

1. You review this plan
2. Short talks with real people, then corrections
3. Plain grey desktop wireframes, tested on the four journeys
4. Looks, as several options on top of the approved wireframes
5. Phone layout, build, deploy with the existing `deploy.yml`
