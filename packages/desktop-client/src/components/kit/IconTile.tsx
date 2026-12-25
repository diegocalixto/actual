import React from 'react';
import type { ReactNode } from 'react';

import { View } from '@actual-app/components/view';

import { cardBrandForAccount } from '#accounts/accountCardBrand';

import { Glyph } from './Glyph';
import { LOOK, lookForCategory } from './looks';
import type { Look } from './looks';

/** What a row, a ring and a button all start with. */
const DEFAULT_SIZE = 50;

function Tile({
  background,
  size,
  isRound,
  children,
}: {
  background: string;
  size: number;
  isRound: boolean;
  children: ReactNode;
}) {
  return (
    <View
      aria-hidden="true"
      style={{
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        borderRadius: isRound ? '50%' : Math.round(size * 0.32),
        background,
      }}
    >
      {children}
    </View>
  );
}

/** A drawing on its own colour, a shade lighter where the light would fall. */
export function IconTile({
  look: { glyph, color },
  size = DEFAULT_SIZE,
  isRound = false,
}: {
  look: Look;
  size?: number;
  isRound?: boolean;
}) {
  return (
    <Tile
      size={size}
      isRound={isRound}
      background={`linear-gradient(150deg, color-mix(in srgb, ${color} 90%, #ffffff), ${color})`}
    >
      <Glyph name={glyph} size={Math.round(size * 0.57)} ground={color} />
    </Tile>
  );
}

export function CategoryTile({
  id,
  name,
  ...tile
}: {
  id: string | null;
  name: string | null;
  size?: number;
  isRound?: boolean;
}) {
  return <IconTile look={lookForCategory({ id, name })} {...tile} />;
}

/** The bank's colours and its name in the app's own type: no logo is copied. */
const BANKS = {
  'itau-personnalite': { ground: ['#4a4d55', '#1b1d21'], word: 'Itaú' },
  itau: { ground: ['#e0701a', '#b84d02'], word: 'Itaú' },
  nubank: { ground: ['#9b3fe0', '#5a1296'], word: 'Nu' },
} as const;

/** An account, by its bank when the name says which. */
export function BankTile({
  name,
  size = DEFAULT_SIZE,
}: {
  name: string;
  size?: number;
}) {
  const brand = cardBrandForAccount(name);
  if (brand === null) {
    return (
      <IconTile
        look={/poupan|saving|reserva/i.test(name) ? LOOK.coin : LOOK.bank}
        size={size}
      />
    );
  }
  const { ground, word } = BANKS[brand];
  return (
    <Tile
      size={size}
      isRound={false}
      background={`linear-gradient(150deg, ${ground[0]}, ${ground[1]})`}
    >
      <span
        style={{
          fontSize: size * (word.length > 2 ? 0.32 : 0.42),
          fontWeight: 750,
          letterSpacing: -0.4,
          color: '#ffffff',
        }}
      >
        {word}
      </span>
    </Tile>
  );
}
