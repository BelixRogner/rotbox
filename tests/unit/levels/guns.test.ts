import { checkLevels } from './check';

/** Still the same at every level. Take off what is done, and test its rules in here like pistol.test.ts does. */
checkLevels('guns', ['smg', 'shotgun', 'rifle', 'launcher', 'minigun', 'storm', 'mine']);
