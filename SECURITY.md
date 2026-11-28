# Security

## What there is to attack

ldrawjs is a static web page. It has no server-side code, no accounts and no
database. Models are opened from and saved to the user's own computer, and
the only thing the page stores is a copy of the open model in the browser's
own storage.

The realistic risks are therefore in the page itself: a model file crafted to
make the editor misbehave, or a problem in how the page loads the parts
library from the address in `public/config.json`.

## Reporting a problem

Please do not open a public issue for a security problem.

Report it privately through GitHub: on the repository page, open the
**Security** tab and choose **Report a vulnerability**. Say what you found,
how to reproduce it, and what you think the impact is.

The maintainers will acknowledge the report as soon as they can. Once a fix
is published you will be credited, unless you would rather not be.

## Supported versions

Only the version currently published from the `main` branch is supported.
