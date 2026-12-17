# The church app: how the office keeps it up to date

Everything the church changes lives in one file: content.json. You do not need to touch anything else.

## What you can change in content.json

- **sunday**: service times and names, in English (en), Kreyòl (ht) and Spanish (es). Every name and description has the same three versions. Mark the worship services with "worship": true, and the countdown on the home screen follows them.
- **prayer_line**: the number and the schedule.
- **events**: name, date and time (for example "2027-01-09T09:00"), and how many hours it lasts. Set "sample" to false once it is real. Past events drop off by themselves.
- **Adding a real event from a template:** the four usual events each have a template in templates/events/. Run, for example, `python3 tools/add_event.py food-distribution 2027-01-09` (add a time like `09:00` if it differs from the usual one). It fills in the names in all three languages, marks the event as real, and replaces the sample one. `python3 tools/add_event.py --list` shows the templates. To make a new kind of event, copy one template file and change the names.
- **food_next**: the next food distribution date.
- **groups**, **leaders**, **sermons**, **announcements**.
- **links**:
  - **livestream**: the direct live link, for watching the service live on Sunday.
  - **youtube_channel**: the church's YouTube channel page, for past services and sermons.
  - **instagram**: the church's Instagram, for photos, updates and event news.
  - **giving**: the church's own giving page. Until it is filled in, the Give button only shows a demo message.
  - **show_read**: `true` shows the Grow page, with a link to 5 free practice questions from The Read (no price, no account, answers not shared with the church). `false` hides it everywhere in the app.
  - **read_taste**: the address of those free questions. Leave it as is.
  - **prayer_share**: `false` keeps prayer requests on each phone (the demo). `true` sends them to the church's leaders: Prayer wall requests appear for everyone only after a leader approves them, and Pastors only requests are seen only by leaders. Requests written in Kreyol, Spanish or French show an automatic English translation underneath, in smaller type.
  - **prayer_api**: the address of the prayer server. Leave it as is.
  - Leaders read and approve requests at https://app.zealousmirror.com/cic-prayer/leader with the leader code.

Every link must start with https://. If one does not, the app ignores it.

## After you change it

Whoever looks after the app runs `python3 build.py` in this folder, then uploads the folder to the web host. Phones pick up the change the next time the app opens with a connection.

## How people install it

Send them the link.

- **iPhone:** open the link in Safari, tap Share, then Add to Home Screen.
- **Android:** open the link in Chrome and tap Install when it is offered.

The app opens full screen and works with no signal after the first visit.

## Age limits (age_rules in content.json)

Each feature has a minimum age. 0 means everyone. A feature can be switched on for the church and still be closed to younger people.

| Setting | What it limits | Default |
|---|---|---|
| prayer_send | sending a request to the prayer wall or the pastors | 13 |
| prayer_reply | replying on the prayer wall | 13 |
| give | opening the giving page | 18 |
| instagram | opening Instagram | 13 |
| youtube_channel | opening the YouTube channel | 13 |
| livestream | watching the live service | 0 |
| read | opening The Read sample | 13 |

The first time someone taps a limited feature, the app asks for their birth month and year. The answer stays on that phone and is never sent anywhere. Under the limit, the app says the feature is for older ages and asks them to talk to a parent or guardian. Everything else in the app keeps working for them.
