import { publishable } from '../lib/content';
import all from './services.json';

export const services = publishable(all, (service) => service.name);
