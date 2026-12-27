import { Injectable } from '@nestjs/common';
import type { Mailable } from '@nestjs/mail';
import { LOGO_CID, LOGO_PATH } from '../../mail/logo.js';
import type { SummaryView } from './weekly-summary.js';

@Injectable()
export class SummaryMail implements Mailable<SummaryView> {
  render(view: SummaryView) {
    return {
      subject: `Rupaid · ${view.title}`,
      template: 'summary',
      context: view,
      attachments: [{ cid: LOGO_CID, path: LOGO_PATH }],
    };
  }
}

@Injectable()
export class BirthdayMail implements Mailable {
  render() {
    return {
      subject: 'Rupaid · Feliz aniversário',
      template: 'birthday',
      context: {},
      attachments: [{ cid: LOGO_CID, path: LOGO_PATH }],
    };
  }
}
