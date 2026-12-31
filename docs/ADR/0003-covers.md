# 3. Covers from Open Library, by cover id, opt-in

**Decision:** Look up a cover id with Open Library's search API, then load the image by cover id, one
request at a time with a gap, no referrer and no credentials. Cache ids and images in IndexedDB. Ask once at
import whether to use covers; title tiles otherwise.

**Why:** Lookups by ISBN are limited to 100 per IP every 5 minutes; lookups by cover id are not. The repo ships
no covers, since cover art belongs to publishers. Open Library allows display use with a link back.

**Unverified:** whether Open Library's image hosts allow CORS. If not, covers still show in the list, and the
share picture uses title tiles. Check on the first deploy.
