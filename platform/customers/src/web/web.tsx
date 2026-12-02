import { UserPlus } from 'lucide-react';
import { defineModuleWeb } from '@onestrand/shell';
import { CUSTOMERS_FEATURE } from '../entries';
import { CustomerDetailPage } from './CustomerDetailPage';
import { CustomerFormPage } from './CustomerFormPage';
import { CustomersPage } from './CustomersPage';
import { customersMessages } from './messages';
import { NEW_PATH } from './texts';
import { TodayCard } from './TodayCard';

/**
 * The web half of the customers (W1-02): the page of the place «Kundschaft», a new customer, one
 * customer and its change, the action under «＋ Erfassen» and the card of due next steps in
 * «Heute». Every entry names the function, so a business that switched it off has no way in.
 */
export const customersWeb = defineModuleWeb({
  id: 'customers',
  place: 'customers',
  messages: customersMessages,
  routes: [
    { id: 'customers.list', feature: CUSTOMERS_FEATURE, path: 'kundschaft', Page: CustomersPage },
    {
      id: 'customers.new',
      feature: CUSTOMERS_FEATURE,
      level: 'operate',
      path: 'kundschaft/neu',
      Page: CustomerFormPage,
    },
    {
      id: 'customers.detail',
      feature: CUSTOMERS_FEATURE,
      path: 'kundschaft/:customerId',
      Page: CustomerDetailPage,
    },
    {
      id: 'customers.edit',
      feature: CUSTOMERS_FEATURE,
      level: 'operate',
      path: 'kundschaft/:customerId/bearbeiten',
      Page: CustomerFormPage,
    },
  ],
  capture: [
    {
      id: 'customers.capture',
      feature: CUSTOMERS_FEATURE,
      level: 'operate',
      path: NEW_PATH,
      label: (m) => m.capture['customers.new'],
      icon: UserPlus,
    },
  ],
  today: [{ id: 'customers.today', feature: CUSTOMERS_FEATURE, band: 'today', Card: TodayCard }],
});
