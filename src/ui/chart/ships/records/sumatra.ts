import type { Part, ShipRecord } from '../record.ts'
import { java, PLAN_AA } from './java.ts'

/**
 * Sumatra after her refit of 1938, as she was in the war with Japan: the Java class's record (`java.ts`, traced from
 * the Navy's sheet "Hr.Ms. Java en Sumatra, Algemeen plan (na verbouwing)", Nationaal Archief 4.MST inv. 3529, which
 * is of both ships) with the after platform's mounts as that sheet draws them: six single-barrelled mounts round the
 * director, and one on the round seat at the platform's after end. Her refit of 1938 gave her six single 40 mm in
 * place of her three twin mounts of 1935 (Navypedia; netherlandsnavy.nl, "6 x 40 mm No. 1 (6 x 1)"), which the six
 * round the director are; what the seventh is no source found says, and it is drawn as the sheet draws it (UNSURE).
 * Java's twin mounts, and what the Java record leaves out for them, are not hers.
 */
function isJavaOnly(p: Part): boolean {
  return p.offPlan?.what === 'twin 40 mm Bofors'
}

export const sumatra: ShipRecord = {
  ...java,
  name: 'Java class (Sumatra)',
  asOf: 'Sumatra after her refit of 1938',
  parts: [...java.parts.filter((p) => !isJavaOnly(p)), ...PLAN_AA],
  leftOut: (java.leftOut ?? []).filter((l) => !l.what.startsWith('a single-barrelled mount')),
}
