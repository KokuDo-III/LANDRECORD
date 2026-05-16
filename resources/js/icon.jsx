import React from 'react';
import * as LucideIcons from 'lucide-react';

function Icon({ name, size = 18, stroke = 1.75, className = '', style }) {
  // Convert PascalCase/kebab-case name to PascalCase for lucide-react exports
  const iconName = name.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
  const FinalName = iconName.charAt(0).toUpperCase() + iconName.slice(1);
  
  const LucideIcon = LucideIcons[FinalName];
  
  if (!LucideIcon) {
    console.warn(`Icon ${name} not found in lucide-react`);
    return null;
  }
  
  return (
    <LucideIcon 
      size={size} 
      strokeWidth={stroke} 
      className={className} 
      style={style} 
    />
  );
}

window.Icon = Icon;
export default Icon;
