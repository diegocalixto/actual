import React from 'react';

import { cardBrandForAccount } from '#accounts/accountCardBrand';
import { AccountCardThumbnail } from '#components/accounts/cardThumbnail/AccountCardThumbnail';
import { IconTile } from '#components/kit/IconTile';
import { iconForAccount } from '#components/v2lab/LabStyle';

/** The bank's card in miniature when the name says which bank, else a glyph. */
export function AccountMark({ name }: { name: string }) {
  const brand = cardBrandForAccount(name);
  return brand ? (
    <AccountCardThumbnail brand={brand} size={38} />
  ) : (
    <IconTile Icon={iconForAccount(name)} hue="var(--dfl-hue-blue)" />
  );
}
