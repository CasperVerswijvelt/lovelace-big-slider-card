import type { ActionConfig, LovelaceCard, LovelaceCardConfig } from 'custom-card-helpers';

export interface CustomCardEntry {
  type: string;
  name: string;
  description: string;
  preview?: boolean;
  getEntitySuggestion?: (hass: unknown, entityId: string) => Record<string, unknown> | null;
}

declare global {
  interface HTMLElementTagNameMap {
    'hui-error-card': LovelaceCard;
  }
  interface Window {
    customCards?: CustomCardEntry[];
  }
}

export interface MousePos {
  x: number;
  y: number;
}
export interface BigSliderCardConfig extends LovelaceCardConfig {
  type: string;
  name?: string;
  entity?: string;
  attribute: string;
  transition?: number;
  height?: number | string;
  width?: number | string;
  color?: string;
  background_color?: string;
  background_color_on?: string;
  text_color_on?: string;
  secondary_text_color?: string;
  secondary_text_color_on?: string;
  text_font_weight?: string | number;
  icon_padding?: number | string;
  icon_color_off?: string;
  text_color?: string;
  icon_color?: string;
  icon_off_color?: string;
  /** No longer has an effect: the brightness filter on the icon was removed. */
  constant_icon_color?: boolean;
  show_icon_halo?: boolean;
  use_alternative_slider_color?: boolean;
  border_color?: string;
  border_radius?: number | string;
  border_style?: string;
  border_width?: number | string;
  icon_size?: number | string;
  icon_box_size?: number | string;
  slider_opacity?: number;
  text_size?: number | string;
  colorize?: boolean;
  icon?: string;
  show_percentage?: boolean;
  bold_text?: boolean;
  no_scale?: boolean;
  no_transition_animation?: boolean;
  immediate_update?: boolean;
  vertical?: boolean;
  min: number;
  max: number;
  min_slide_time: number;
  hold_time: number;
  settle_time: number;
  tap_action: ActionConfig;
  hold_action?: ActionConfig;
}
