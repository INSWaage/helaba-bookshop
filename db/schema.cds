using { cuid } from '@sap/cds/common';

namespace demo.bookshop;

entity Authors : cuid {
  name : String(100) not null;
}

entity Books : cuid {
  title  : String(160) not null;
  author : Association to Authors not null;
  price  : Decimal(9,2) not null;
  stock  : Integer not null;
}
