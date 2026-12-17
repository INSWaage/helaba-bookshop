using { demo.bookshop as db } from '../db/schema';

@path: 'catalog'
// CAP's XSUAA strategy requires authentication in Cloud Foundry.
service CatalogService {
  @readonly entity Books as projection on db.Books {
    ID, title, author.name as authorName, price, stock
  };
  @readonly entity Authors as projection on db.Authors;
}
