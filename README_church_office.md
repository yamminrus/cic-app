# The church app: how the office keeps it up to date

Everything the church changes lives in one file: content.json. You do not need to touch anything else.

## What you can change in content.json

- **sunday**: service times and names, in English (en), Kreyòl (ht) and Spanish (es). Every name and description has the same three versions. Mark the worship services with "worship": true, and the countdown on the home screen follows them.
- **prayer_line**: the number and the schedule.
- **events**: name, date and time (for example "2027-01-09T09:00"), and how many hours it lasts. Set "sample" to false once it is real. Past events drop off by themselves.
- **food_next**: the next food distribution date.
- **groups**, **leaders**, **sermons**, **announcements**.
- **links**:
  - **livestream**: the YouTube or Facebook live page.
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
