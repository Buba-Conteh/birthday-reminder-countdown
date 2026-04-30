/**
 * Android home-screen widget component.
 *
 * This file is a SEPARATE bundle entry point registered via the
 * react-native-android-widget config plugin. It is NOT imported anywhere in
 * the main app bundle — Metro only bundles it when building the widget target.
 *
 * Prerequisites (run before EAS build):
 *   bun add react-native-android-widget
 *
 * Registration in app.json plugins:
 *   ["react-native-android-widget", {
 *     "widgets": [{ "name": "BirthdayWidget", "label": "Next Birthday" }]
 *   }]
 */

import React from 'react';
import {
  FlexWidget,
  TextWidget,
  // @ts-ignore — package must be installed before build
} from 'react-native-android-widget';
import { WidgetBirthday } from '@/utils/widget-data';

const PURPLE = '#8A2BE2';
const WHITE = '#FFFFFF';
const LIGHT_GRAY = '#F3F0FF';

function daysLabel(days: number): string {
  if (days === 0) return 'Today! 🎂';
  if (days === 1) return 'Tomorrow';
  return `${days} days`;
}

interface Props {
  widgetInfo: {
    width: number;
    height: number;
  };
}

export function BirthdayWidget({ widgetInfo }: Props) {
  // Data is read from SharedStorage written by syncWidgetData()
  // @ts-ignore
  const raw: string = globalThis.__widgetData ?? '[]';
  let birthdays: WidgetBirthday[] = [];
  try {
    birthdays = JSON.parse(raw);
  } catch {
    birthdays = [];
  }

  const primary = birthdays[0] ?? null;
  const secondary = birthdays[1] ?? null;

  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        backgroundColor: WHITE,
        borderRadius: 20,
        padding: 16,
      }}
    >
      {/* Header */}
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <TextWidget
          text="🎂"
          style={{ fontSize: 18, marginRight: 6 }}
        />
        <TextWidget
          text="Upcoming Birthdays"
          style={{ fontSize: 13, fontWeight: 'bold', color: PURPLE, flex: 1 }}
        />
      </FlexWidget>

      {primary ? (
        <>
          {/* Primary birthday */}
          <FlexWidget
            style={{
              backgroundColor: LIGHT_GRAY,
              borderRadius: 12,
              padding: 10,
              marginBottom: secondary ? 8 : 0,
            }}
          >
            <TextWidget
              text={primary.name}
              style={{ fontSize: 15, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 2 }}
            />
            <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <TextWidget
                text={primary.relationship}
                style={{ fontSize: 11, color: '#666' }}
              />
              <TextWidget
                text={daysLabel(primary.daysUntil)}
                style={{ fontSize: 11, fontWeight: 'bold', color: PURPLE }}
              />
            </FlexWidget>
            {primary.turningAge !== null && (
              <TextWidget
                text={`Turning ${primary.turningAge}`}
                style={{ fontSize: 10, color: '#888', marginTop: 2 }}
              />
            )}
          </FlexWidget>

          {/* Secondary birthday */}
          {secondary && (
            <FlexWidget
              style={{
                borderRadius: 12,
                padding: 10,
                borderWidth: 1,
                borderColor: '#E8E0FF',
              }}
            >
              <TextWidget
                text={secondary.name}
                style={{ fontSize: 13, fontWeight: 'bold', color: '#1A1A2E', marginBottom: 2 }}
              />
              <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <TextWidget
                  text={secondary.relationship}
                  style={{ fontSize: 10, color: '#666' }}
                />
                <TextWidget
                  text={daysLabel(secondary.daysUntil)}
                  style={{ fontSize: 10, fontWeight: 'bold', color: PURPLE }}
                />
              </FlexWidget>
            </FlexWidget>
          )}
        </>
      ) : (
        <FlexWidget style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <TextWidget
            text="No upcoming birthdays"
            style={{ fontSize: 13, color: '#999' }}
          />
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
