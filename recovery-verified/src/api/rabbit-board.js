import original from './rabbit-board-impl.mjs';
import {protectStorage} from './rabbit-storage-policy.mjs';
export default protectStorage(original);
