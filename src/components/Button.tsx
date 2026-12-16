import React, { ComponentType, ReactElement, useState } from 'react'
import { StyleProp, ViewStyle, useWindowDimensions } from 'react-native'
import { SvgProps } from 'react-native-svg'
import styled, { css, useTheme } from 'styled-components/native'

import { BUTTONS_THEME, ButtonTheme } from '../constants/data'
import { Color } from '../constants/theme/colors'
import { Subheading } from './text/Subheading'
import { toButtonCase } from './text/uppercase'

const BUTTON_WIDTH_RATIO = 0.7

type ThemedButtonProps = {
  buttonTheme: ButtonTheme
  backgroundColor: Color | 'transparent'
  disabled?: boolean
  isPressed: boolean
  width: number | undefined
}

type ThemedLabelProps = {
  color: string
}

const ThemedButton = styled.Pressable<ThemedButtonProps>`
  ${props =>
    props.buttonTheme === BUTTONS_THEME.outlined &&
    !props.disabled &&
    css`
      border-color: ${props.theme.colors.primary};
      border-width: 1px;
    `};
  flex-direction: row;
  padding: 12px ${props => props.theme.spacings.sm};
  align-items: center;
  border-radius: 56px;
  justify-content: center;
  margin-bottom: ${props => props.theme.spacings.sm};
  background-color: ${props => props.backgroundColor};
  ${props =>
    props.width &&
    css`
      width: ${props.width}px;
    `};
  ${props =>
    props.buttonTheme === BUTTONS_THEME.text &&
    css`
      opacity: ${props.isPressed ? props.theme.styles.pressOpacity.min : props.theme.styles.pressOpacity.max};
    `};
`

export const Label = styled(Subheading)<ThemedLabelProps>`
  color: ${props => props.color};
  text-align: center;
  padding: ${props => `0 ${props.theme.spacings.xs}`};
`

type ButtonProps = {
  onPress: () => void
  label: string
  buttonTheme: ButtonTheme
  disabled?: boolean
  iconLeft?: ComponentType<SvgProps>
  iconRight?: ComponentType<SvgProps>
  style?: StyleProp<ViewStyle>
  fitToContentWidth?: boolean
  iconSize?: number
  testID?: string
  textColor?: Color
  accessibilityRole?: 'button' | 'link'
}

const Button = (props: ButtonProps): ReactElement => {
  const [isPressed, setIsPressed] = useState<boolean>(false)
  const theme = useTheme()
  const { width: screenWidth } = useWindowDimensions()
  const {
    label,
    onPress,
    disabled = false,
    buttonTheme = BUTTONS_THEME.outlined,
    style,
    iconSize: customIconSize,
    fitToContentWidth,
    testID = 'button',
    textColor,
    accessibilityRole = 'button',
  } = props
  const iconSize = customIconSize ?? theme.spacingsPlain.md
  const buttonWidth = fitToContentWidth ? undefined : screenWidth * BUTTON_WIDTH_RATIO

  const getTextColor = (): Color => {
    const defaultTextColor = buttonTheme === BUTTONS_THEME.contained ? theme.colors.background : theme.colors.primary
    const enabledTextColor = textColor ?? defaultTextColor
    return disabled ? theme.colors.placeholder : enabledTextColor
  }

  const getBackgroundColor = (): Color | 'transparent' => {
    if (disabled) {
      return buttonTheme === BUTTONS_THEME.text ? 'transparent' : theme.colors.disabled
    }
    if (isPressed) {
      if (buttonTheme === BUTTONS_THEME.text) {
        return 'transparent'
      }
      return buttonTheme === BUTTONS_THEME.contained ? theme.colors.containedButtonSelected : theme.colors.placeholder
    }
    if (buttonTheme === BUTTONS_THEME.contained) {
      return theme.colors.primary
    }
    return 'transparent'
  }

  return (
    <ThemedButton
      buttonTheme={buttonTheme}
      testID={testID}
      isPressed={isPressed}
      backgroundColor={getBackgroundColor()}
      onPress={onPress}
      disabled={disabled}
      width={buttonWidth}
      style={style}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      accessibilityRole={accessibilityRole}
    >
      {/* eslint-disable-next-line react/destructuring-assignment */}
      {props.iconLeft && (
        <props.iconLeft color={getTextColor()} testID='button-icon-left' width={iconSize} height={iconSize} />
      )}
      <Label color={getTextColor()}>{toButtonCase(label)}</Label>
      {/* eslint-disable-next-line react/destructuring-assignment */}
      {props.iconRight && (
        <props.iconRight color={getTextColor()} testID='button-icon-right' width={iconSize} height={iconSize} />
      )}
    </ThemedButton>
  )
}

export default Button
