import type {ReactNode} from 'react';
import {motion} from 'framer-motion';
import {getTransition, staggerItem, useReducedMotion} from '@_linked/primitives/motion';
import {type FormGroup, groupIsSection} from '../formSections.js';
import style from './FormGroupSection.module.css';

export interface FormGroupSectionProps {
  /** The section's group; absent for the ungrouped fields of a form. */
  group?: FormGroup;
  children: ReactNode;
}

/**
 * One section of a form or record view (see `formSections`). A group renders as a section: its
 * label as a heading, its description as a muted line, its fields in a light frame. A group
 * marked `displayHidden`, and the ungrouped fields, render inline: no heading, no frame.
 */
export function FormGroupSection({group, children}: FormGroupSectionProps) {
  const reducedMotion = useReducedMotion();
  if (!groupIsSection(group)) return <>{children}</>;
  return (
    <motion.section
      className={style.section}
      aria-label={group.label}
      data-testid="form-group"
      data-group={group.id}
      variants={staggerItem}
      transition={getTransition(reducedMotion)}
    >
      <h3 className={style.heading}>{group.label}</h3>
      {group.description && <p className={style.description}>{group.description}</p>}
      <div>{children}</div>
    </motion.section>
  );
}

export default FormGroupSection;
