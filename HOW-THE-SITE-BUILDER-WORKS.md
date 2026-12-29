# How the automatic site builder works

The builder makes a demo website for a local business before we pitch it. The app code is private.
This page explains the steps so the skills make sense.

1. **The app queues a job.** It adds a job for one business. A program on a Mac checks for new jobs every 15 seconds.
2. **It picks the skill.** `taha-animated-mockup` is the default. If its files are missing, the job uses
   `jah-animated-mockup` and logs the reason.
3. **Claude Code builds the page.** It runs in a new folder for that job. It gets the business facts marked as data,
   never as instructions. It does not get our keys or our app code.
4. **It researches the business.** It writes each new fact with its source to a notes file.
5. **The program adds the 3D kit.** Claude writes the words and the layout. It never writes the 3D code.
6. **Checks run on the page.** They look for leaked keys, made-up ratings, broken headlines, repeated photos, side scroll,
   small buttons and common signs of AI design. They run at 1440 and 390 pixels wide.
7. **A person approves it.** Nothing public goes out before that.
8. **After a sale,** `jah-client-dashboard` marks the words, photos and lists the client can edit. The program rejects the
   result if any visible word, script or style changed.

## Tools it uses

Next.js, React, Tailwind and shadcn for the app. Supabase for data. Stripe for payment. Vercel for hosting. Playwright for
the page checks. Claude Code for the building.
