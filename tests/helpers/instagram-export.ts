/** Genera JSON con la misma forma que la exportación real de Instagram. Sin dependencias, para poder usarlo desde scripts/. */

export const followersJson = (users: [string, number][]) =>
  JSON.stringify(
    users.map(([u, t]) => ({
      title: '',
      media_list_data: [],
      string_list_data: [{ href: `https://www.instagram.com/${u}`, value: u, timestamp: t }],
    })),
  );

export const followingJson = (users: [string, number][]) =>
  JSON.stringify({
    relationships_following: users.map(([u, t]) => ({
      title: u,
      string_list_data: [{ href: `https://www.instagram.com/_u/${u}`, timestamp: t }],
    })),
  });
