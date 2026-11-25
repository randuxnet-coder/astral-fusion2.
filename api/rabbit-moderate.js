import original from './rabbit-moderate-impl.mjs';
import {protectStorage} from './rabbit-storage-policy.mjs';
export default protectStorage(original);
