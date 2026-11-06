import { json, readJson } from '../../src/lib/http.js';
import { requireClient, publicUser } from '../../src/lib/auth.js';
import { validateLang } from '../../src/lib/validate.js';

export async function onRequestGet(context) {
  const user = await requireClient(context);
  return json({ user: publicUser(user) });
}

// Saves the preferred language of the portal.
export async function onRequestPatch(context) {
  const user = await requireClient(context);
  const body = await readJson(context.request);
  const lang = validateLang(body.lang);
  await context.env.DB.prepare('UPDATE users SET lang = ? WHERE id = ?').bind(lang, user.id).run();
  return json({ user: { ...publicUser(user), lang } });
}
