import verifiedJson from './lahore_public_money_verified.json';
import { PublicMoneyRecord } from '../types/publicMoney';

export const VERIFIED_RECORDS: PublicMoneyRecord[] =
  verifiedJson as PublicMoneyRecord[];
