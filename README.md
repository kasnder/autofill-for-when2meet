# Autofill for When2meet

Choose when you want to meet. The extension checks your calendars for conflicts and fills in the free 15-minute slots on your When2meet poll.

**The default is Monday to Friday, 9 am to 5 pm, in your browser’s local time zone.** You can change the days and hours before filling in a poll.

## Install in Brave or Chrome

1. [Download the extension ZIP](https://github.com/kasnder/autofill-for-when2meet/releases/latest/download/autofill-for-when2meet.zip). Extract it to a folder you can keep. On Windows, right-click the ZIP and choose **Extract All**.
2. Open a new tab and enter `brave://extensions` in Brave or `chrome://extensions` in Chrome.
3. Turn on **Developer mode** and click **Load unpacked**.
4. Choose the extracted folder containing `manifest.json`. Keep that folder in place while you use the extension.

Already using this fork? Update the files in the same folder and click **Reload** on the extensions page.

## Find your calendar link

**Public and private iCal links both work.** For polls with specific dates, the extension only needs busy times. Event titles, locations and descriptions are optional.

For **Google Calendar**, open **Settings** on a computer, select your calendar under **Settings for my calendars**, then choose **Integrate calendar**.

- **Already sharing busy times publicly?** Copy the **Public address in iCal format**. The **See only free/busy (hide details)** setting hides event details, but anyone can see when you are busy. [Google’s public calendar guide](https://support.google.com/calendar/answer/37083)
- **Keeping your calendar private?** Copy the **Secret address in iCal format**. Keep this link private because anyone with it may be able to read your events. [Google’s private link guide](https://support.google.com/calendar/answer/37648)

For other calendar providers:

- **Outlook** — Under **Settings → Calendar → Shared calendars**, look for **Publish a calendar**. Use the **ICS** link. Check what the link will share before publishing.
- **iCloud** — If your calendar is already public, copy its sharing link. Turning on **Public Calendar** makes the calendar accessible to anyone with the link.

## Fill in a poll

1. Open a When2meet poll, enter your name and sign in to the poll.
2. Click the puzzle-piece icon in the browser toolbar and choose **Autofill for When2meet**.
3. Paste your link into **iCal links (public or private)**. For multiple calendars, paste one link per line.
4. Select your **Working days**, **Start** and **End**. Check the time zone below the hours. With a 5 pm end time, the last slot you can offer starts at 4:45 pm.
5. Click **Update When2meet**. The first time, allow access to each calendar site you chose.

**Updating immediately replaces your answer**, including manual selections. It clears busy times and slots outside your schedule. Review the grid afterward and adjust individual times by hand. Run the extension again when your calendar changes.

## Common questions

**Will a busy-only feed work?** Yes. Version 1.1.1 supports both calendar events (`VEVENT`) and free/busy intervals (`VFREEBUSY`). Busy, tentative and unavailable periods block time. Periods marked free leave other calendar conflicts intact. Check that the feed covers your poll dates.

**What happens when I travel?** Working hours follow your browser’s time zone. If the poll displays a different zone, the same slots may appear under different hours on the grid.

**Which events block time?** In dated polls, any overlap with a busy event blocks the whole 15-minute slot. Cancelled events and events marked free are ignored. An all-day event blocks time if your calendar marks it busy.

**What if the poll only lists weekdays?** The extension checks the next four weeks. For regular calendars, it checks recurring events and skips one-off appointments. Busy-only intervals carry no recurrence information, so any busy interval in those weeks blocks the matching weekday and time.

**Where is my information stored?** The extension saves your links and work schedule in this browser. It reads events from your calendar provider and calculates availability locally. When2meet receives your availability without event titles or descriptions. [Privacy details](PRIVACY.md)

**What if saving fails?** Refresh the poll to see what When2meet saved, check your links and try again.

<details>
<summary>Developer notes and packaging</summary>

Load the repository folder as an unpacked extension. Run the tests with Node.js in the time zone expected by the recurring-event examples.

On Windows, use PowerShell.

```powershell
$env:TZ = 'Asia/Seoul'
node test.js
```

On macOS or Linux, run the following command.

```sh
TZ=Asia/Seoul node test.js
```

The extension uses activeTab and scripting to read and update the current poll, storage for preferences, and optional HTTPS access for the calendar hosts you enter. The iCal parser is bundled in the vendor folder.

To package a release, update the version in the manifest, commit the change and run the following command.

```sh
git archive --format=zip -o autofill-for-when2meet.zip HEAD manifest.json popup.html popup.js calendar.js vendor icons
```

For Chrome Web Store distribution, upload the ZIP through the [developer dashboard](https://chrome.google.com/webstore/devconsole) with screenshots, the 128-pixel icon, a privacy policy and permission explanations.

</details>

Based on the [original Autofill for When2meet extension](https://github.com/dohyun06/autofill-for-when2meet).
