import React, { useState } from 'react';
import type { ReactNode } from 'react';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { Text } from '@actual-app/components/text';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

import { ToggleField } from '#components/mobile/MobileForms';

import { IconTile } from './IconTile';
import { spokenOnlyClass } from './KitStyle';
import { LineIcon } from './LineIcon';
import { FIELD_LOOK } from './looks';
import type { Look } from './looks';

/** On the desktop a form is a small window, and its lines are closer. */
const DESKTOP_TILE = 46;

/**
 * The measures of a form's own controls, large enough to read and to hit. Each
 * is drawn by a component with a size of its own, so they are reached from
 * around rather than one by one.
 */
export const formSkinClass = css({
  '& input:not([type="checkbox"])': {
    minHeight: 46,
    padding: '0 14px',
    borderRadius: 12,
    fontSize: 15.5,
    fontWeight: 550,
  },
});

/** What a control that is a button needs to sit beside the fields. */
export const formButtonStyle = {
  minHeight: 46,
  padding: '0 14px',
  borderRadius: 12,
  fontSize: 15.5,
  fontWeight: 550,
} as const;

const LINE_TITLE_STYLE = { fontSize: 16, fontWeight: 600 } as const;

type FormLineProps = {
  look?: Look;
  /** In place of `look`, where the drawing is not a plain one: a bank's. */
  tile?: ReactNode;
  /** What it is, for whoever does not see the drawing. */
  label?: string;
  htmlFor?: string;
  /** At the end of the line: a switch, or how the value is to be read. */
  end?: ReactNode;
  children: ReactNode;
};

/**
 * A field of a form: the drawing says what it is, so nothing is written above
 * it, and what holds the value comes beside it.
 */
export function FormLine({
  look,
  tile,
  label,
  htmlFor,
  end,
  children,
}: FormLineProps) {
  const { isNarrowWidth } = useResponsive();
  return (
    <View
      style={{
        flexShrink: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        ...(isNarrowWidth
          ? { minHeight: 66, padding: '8px 20px' }
          : { minHeight: DESKTOP_TILE }),
      }}
    >
      {tile ??
        (look && (
          <IconTile
            look={look}
            {...(!isNarrowWidth && { size: DESKTOP_TILE })}
          />
        ))}
      {label && (
        <label htmlFor={htmlFor} className={spokenOnlyClass}>
          {label}
        </label>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
      {end}
    </View>
  );
}

/** A line that is on or off. */
export function SwitchLine({
  look,
  id,
  isOn,
  isDisabled,
  onToggle,
  note,
  children,
}: {
  look: Look;
  id: string;
  isOn: boolean;
  isDisabled?: boolean;
  onToggle: (isOn: boolean) => void;
  /** What it changes, where its name alone would not say. */
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <FormLine
      look={look}
      end={
        <ToggleField
          id={id}
          isOn={isOn}
          isDisabled={isDisabled}
          onToggle={onToggle}
        />
      }
    >
      <View style={{ gap: 2, opacity: isDisabled ? 0.5 : 1 }}>
        <label htmlFor={id} style={LINE_TITLE_STYLE}>
          {children}
        </label>
        {note && (
          <Text
            style={{
              fontSize: 13.5,
              lineHeight: 1.35,
              color: 'var(--dfl-text-2)',
            }}
          >
            {note}
          </Text>
        )}
      </View>
    </FormLine>
  );
}

const pressedLineClass = css({
  flexShrink: 0,
  display: 'block',
  width: '100%',
  padding: 0,
  border: 0,
  borderRadius: 14,
  color: 'inherit',
  fontWeight: 400,
  textAlign: 'left',
  whiteSpace: 'normal',
  '&[data-hovered]': {
    color: 'inherit',
    backgroundColor: 'var(--dfl-inset)',
  },
  '&[data-pressed]': { color: 'inherit', opacity: 0.8 },
});

/** A line that leads somewhere, or does something. */
export function PressLine({
  look,
  onPress,
  children,
}: {
  look: Look;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Button variant="bare" onPress={onPress} className={pressedLineClass}>
      <FormLine look={look}>
        <Text style={LINE_TITLE_STYLE}>{children}</Text>
      </FormLine>
    </Button>
  );
}

/** The lines few will ever need, behind one that says so. */
export function FormFold({
  title,
  look = FIELD_LOOK.advanced,
  children,
}: {
  title: string;
  look?: Look;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        variant="bare"
        aria-expanded={isOpen}
        onPress={() => setIsOpen(!isOpen)}
        className={pressedLineClass}
      >
        <FormLine
          look={look}
          end={
            <View
              style={{
                marginRight: 10,
                color: 'var(--dfl-text-2)',
                transition: 'transform .15s ease',
                transform: isOpen ? 'rotate(90deg)' : 'none',
              }}
            >
              <LineIcon name="next" size={18} weight={2.4} />
            </View>
          }
        >
          <Text style={LINE_TITLE_STYLE}>{title}</Text>
        </FormLine>
      </Button>
      {isOpen && children}
    </>
  );
}
