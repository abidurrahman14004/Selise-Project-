import React from 'react';

const ICON_MAP = {
  AlertCircle: 'error',
  AlertTriangle: 'warning',
  ArrowLeft: 'arrow_back',
  ArrowRight: 'arrow_forward',
  Award: 'workspace_premium',
  BarChart2: 'bar_chart',
  Bell: 'notifications',
  BookOpen: 'menu_book',
  Briefcase: 'work',
  Camera: 'photo_camera',
  Check: 'check',
  CheckCircle: 'check_circle',
  ChevronDown: 'expand_more',
  ChevronLeft: 'chevron_left',
  ChevronRight: 'chevron_right',
  ChevronUp: 'expand_less',
  Clock: 'schedule',
  Code: 'code',
  CreditCard: 'credit_card',
  DollarSign: 'payments',
  Download: 'download',
  Edit: 'edit',
  Eye: 'visibility',
  EyeOff: 'visibility_off',
  FileText: 'description',
  Globe: 'public',
  GraduationCap: 'school',
  LayoutDashboard: 'dashboard',
  Link: 'link',
  Lock: 'lock',
  LogOut: 'logout',
  Mail: 'mail',
  Menu: 'menu',
  PlayCircle: 'play_circle',
  Plus: 'add',
  RefreshCw: 'refresh',
  RotateCw: 'autorenew',
  Save: 'save',
  Search: 'search',
  Send: 'send',
  Settings: 'settings',
  Share2: 'share',
  Shield: 'shield',
  ShoppingCart: 'shopping_cart',
  SlidersHorizontal: 'tune',
  Star: 'star',
  Tag: 'sell',
  Trash2: 'delete',
  TrendingUp: 'trending_up',
  Upload: 'upload',
  User: 'person',
  Users: 'groups',
  Video: 'smart_display',
  X: 'close',
  XCircle: 'cancel',
};

const GoogleIconBase = React.forwardRef(function GoogleIconBase(
  {
    symbol = 'help',
    size = 20,
    color,
    className = '',
    style,
    strokeWidth,
    filled = false,
    ...props
  },
  ref,
) {
  const resolvedStyle = {
    fontSize: size,
    width: size,
    height: size,
    ...(color != null ? { color } : {}),
    ...style,
  };

  return (
    <span
      ref={ref}
      className={`google-icon material-symbols-outlined${filled ? ' google-icon--filled' : ''}${className ? ` ${className}` : ''}`}
      style={resolvedStyle}
      aria-hidden="true"
      {...props}
    >
      {symbol}
    </span>
  );
});

function createIcon(name, options = {}) {
  return React.forwardRef(function IconComponent(props, ref) {
    return <GoogleIconBase ref={ref} symbol={ICON_MAP[name] || 'help'} filled={options.filled} {...props} />;
  });
}

export const GoogleSymbol = React.forwardRef(function GoogleSymbol(props, ref) {
  return <GoogleIconBase ref={ref} {...props} />;
});

export const AlertCircle = createIcon('AlertCircle');
export const AlertTriangle = createIcon('AlertTriangle');
export const ArrowLeft = createIcon('ArrowLeft');
export const ArrowRight = createIcon('ArrowRight');
export const Award = createIcon('Award');
export const BarChart2 = createIcon('BarChart2');
export const Bell = createIcon('Bell');
export const BookOpen = createIcon('BookOpen');
export const Briefcase = createIcon('Briefcase');
export const Camera = createIcon('Camera');
export const Check = createIcon('Check');
export const CheckCircle = createIcon('CheckCircle', { filled: true });
export const ChevronDown = createIcon('ChevronDown');
export const ChevronLeft = createIcon('ChevronLeft');
export const ChevronRight = createIcon('ChevronRight');
export const ChevronUp = createIcon('ChevronUp');
export const Clock = createIcon('Clock');
export const Code = createIcon('Code');
export const CreditCard = createIcon('CreditCard');
export const DollarSign = createIcon('DollarSign');
export const Download = createIcon('Download');
export const Edit = createIcon('Edit');
export const Eye = createIcon('Eye');
export const EyeOff = createIcon('EyeOff');
export const FileText = createIcon('FileText');
export const Globe = createIcon('Globe');
export const GraduationCap = createIcon('GraduationCap');
export const LayoutDashboard = createIcon('LayoutDashboard');
export const Link = createIcon('Link');
export const Lock = createIcon('Lock');
export const LogOut = createIcon('LogOut');
export const Mail = createIcon('Mail');
export const Menu = createIcon('Menu');
export const PlayCircle = createIcon('PlayCircle', { filled: true });
export const Plus = createIcon('Plus');
export const RefreshCw = createIcon('RefreshCw');
export const RotateCw = createIcon('RotateCw');
export const Save = createIcon('Save');
export const Search = createIcon('Search');
export const Send = createIcon('Send');
export const Settings = createIcon('Settings');
export const Share2 = createIcon('Share2');
export const Shield = createIcon('Shield');
export const ShoppingCart = createIcon('ShoppingCart');
export const SlidersHorizontal = createIcon('SlidersHorizontal');
export const Star = createIcon('Star', { filled: true });
export const Tag = createIcon('Tag');
export const Trash2 = createIcon('Trash2');
export const TrendingUp = createIcon('TrendingUp');
export const Upload = createIcon('Upload');
export const User = createIcon('User');
export const Users = createIcon('Users');
export const Video = createIcon('Video');
export const X = createIcon('X');
export const XCircle = createIcon('XCircle', { filled: true });
