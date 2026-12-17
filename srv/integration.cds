using { demo.bookshop as db } from '../db/schema';

@path: 'integration'
@requires: 'internal-user'
service IntegrationService {
  @insertonly
  entity Books as projection on db.Books;

  // Provides the target for CAP's author reference validation.
  @readonly
  @cds.api.ignore
  entity Authors as projection on db.Authors;
}

annotate IntegrationService.Books with {
  title  @mandatory;
  author @mandatory @assert.target;
  price  @mandatory @assert.range: [0, _];
  stock  @mandatory @assert.range: [0, _];
};
