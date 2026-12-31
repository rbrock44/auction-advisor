import * as _ from 'lodash';
import * as XLSX from 'xlsx';
import { TestBed } from '@angular/core/testing';
import { SettingsService } from './settings.service';
import { ExcelService } from './excel.service';
import { Person } from '../model/person.model';
import { Donation } from '../model/donation.model';
import { Purchase } from '../model/purchase.model';
import { Product } from '../model/product.model';
import { Pages } from '../constants/constants';
import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';

describe('SettingsService', () => {
    let service: SettingsService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                SettingsService,
                ExcelService
            ]
        });

        service = TestBed.inject(SettingsService);
        // Start each test from a clean slate regardless of what earlier
        // tests (or a stale localStorage) may have left behind.
        service.people = [];
        service.purchases = [];
    });

    afterEach(() => {
        // add()/edit() write through to localStorage, which every test in this
        // file shares, and may outlive it depending on how the runner isolates a
        // run. Leaving Person/Purchase JSON behind here would leak into later
        // suites (e.g. component specs that construct SettingsService and read
        // it back as plain JSON, losing prototype methods like Person.name()).
        window.localStorage.clear();
    });

    describe('add()', () => {
        it('adds a Person and pushes it into the people array', () => {
            const person = new Person({ firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' });

            service.add(person);

            expect(service.people.length).toBe(1);
            expect(service.people[0].firstName).toBe('Jane');
            expect(service.people[0].id).toBe(0);
        });

        it('adds a Purchase and pushes it into the purchases array (not people)', () => {
            const purchase = new Purchase({ purchasedBy: 1, productId: 2, amount: 25 });

            service.add(purchase);

            expect(service.purchases.length).toBe(1);
            expect(service.purchases[0].amount).toBe(25);
            expect(service.people.length).toBe(0);
        });
    });

    describe('edit()', () => {
        it('updates the matching Person in place by id', () => {
            const person = new Person({ firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' });
            service.add(person);
            const addedId = service.people[0].id;

            const edited = new Person({ id: addedId, firstName: 'Janet', lastName: 'Doe', email: 'janet@example.com' });
            service.edit(edited);

            expect(service.people.length).toBe(1);
            expect(service.people[0].firstName).toBe('Janet');
        });
    });
});

describe('SettingsService after a reload', () => {
    // A fresh injector builds a new service from localStorage, as a page reload does.
    function reload(): SettingsService {
        TestBed.resetTestingModule();
        return TestBed.inject(SettingsService);
    }

    beforeEach(() => {
        const service = TestBed.inject(SettingsService);
        service.add(new Person({ firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' }));
        service.add(new Product({ name: 'Quilt', description: 'Handmade' }));
        service.add(new Donation({ productId: 0, donatedBy: 0, estimatedValue: 50 }));
        service.add(new Purchase({ productId: 0, purchasedBy: 0, amount: 25 }));
    });

    it('should read saved records back as model instances', () => {
        const service = reload();

        expect(service.people[0].name()).toBe('Jane Doe');
        expect(service.products[0].display()).toBe('Quilt - Handmade');
        expect(service.donations[0]).toBeInstanceOf(Donation);
        expect(service.purchases[0]).toBeInstanceOf(Purchase);
    });

    it('should save an edited copy of a reloaded record', () => {
        const service = reload();

        const copy = _.cloneDeep(service.purchases[0]);
        copy.amount = 40;
        service.edit(copy);

        expect(reload().purchases[0].amount).toBe(40);
    });
});

describe('SettingsService page history', () => {
    let service: SettingsService;
    let location: Location;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [SettingsService, ExcelService, provideLocationMocks()]
        });
        service = TestBed.inject(SettingsService);
        location = TestBed.inject(Location);
    });

    it('should push a history entry when navigating to a page', () => {
        service.navigateTo(Pages.People);
        expect(service.show[Pages.People]).toBe(true);
        expect(location.path()).toContain('page=People');
    });

    it('should return to the previous page when the browser goes back', () => {
        service.navigateTo(Pages.People);
        service.navigateTo(Pages.Donations);
        location.back();
        expect(service.show[Pages.People]).toBe(true);
        expect(service.show[Pages.Donations]).toBe(false);
    });

    it('should not push a duplicate entry for the page already shown', () => {
        service.navigateTo(Pages.People);
        service.navigateTo(Pages.People);
        location.back();
        expect(service.show[Pages.Products]).toBe(true);
    });

    it('should restore a deep-linked page with Products underneath', () => {
        location.replaceState('/?page=Purchases');
        service.restorePageFromUrl();
        expect(service.show[Pages.Purchases]).toBe(true);

        location.back();
        expect(service.show[Pages.Products]).toBe(true);
    });
});

describe('SettingsService share link', () => {
    let service: SettingsService;
    let location: Location;

    beforeEach(() => {
        window.localStorage.clear();
        TestBed.configureTestingModule({
            providers: [SettingsService, ExcelService, provideLocationMocks()]
        });
        service = TestBed.inject(SettingsService);
        location = TestBed.inject(Location);
    });

    afterEach(() => window.localStorage.clear());

    it('should round-trip the auction through a share link', async () => {
        service.add(new Person({ firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' }));
        service.add(new Product({ name: 'Quilt', description: 'Handmade' }));
        service.add(new Purchase({ purchasedBy: 0, productId: 0, amount: 120 }));
        const url = new URL(await service.buildShareUrl());
        const value = url.searchParams.get('auction');

        const auction = await service.parseShareValue(value);
        expect(auction.people[0].firstName).toBe('Jane');
        expect(auction.products[0].name).toBe('Quilt');
        expect(auction.purchases[0].amount).toBe(120);
        expect(auction.title).toBe(service.title);
    });

    // Returns the rejection message so each test can match on it.
    async function rejectionMessage(value: string): Promise<string> {
        try {
            await service.parseShareValue(value);
            return '';
        }
        catch (error) {
            return (error as Error).message;
        }
    }

    it('should reject a broken share link', async () => {
        expect(await rejectionMessage('zNotReal')).toMatch(/broken/);
    });

    it('should reject a link that decodes to something other than an auction', async () => {
        const value = 'j' + btoa(JSON.stringify({ hello: 'world' })).replace(/=+$/, '');
        expect(await rejectionMessage(value)).toMatch(/broken/);
    });

    it('should strip the shared auction from the url but keep the page', () => {
        location.replaceState('/?page=Settings&auction=zabc');
        expect(service.readSharedAuctionFromUrl()).toBe('zabc');
        service.clearSharedAuctionFromUrl();
        expect(location.path()).toBe('/?page=Settings');
        expect(service.readSharedAuctionFromUrl()).toBeNull();
    });
});

describe('SettingsService auction history', () => {
    let service: SettingsService;

    beforeEach(() => {
        window.localStorage.clear();
        TestBed.configureTestingModule({
            providers: [SettingsService, ExcelService, provideLocationMocks()]
        });
        service = TestBed.inject(SettingsService);
    });

    afterEach(() => window.localStorage.clear());

    function recordSale(name: string, amount: number): void {
        service.add(new Product({ name, description: 'desc' }));
        const productId = service.products[service.products.length - 1].id;
        service.add(new Purchase({ purchasedBy: 0, productId, amount }));
    }

    it('should save the auction to history and clear its records on new auction', () => {
        service.add(new Person({ firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' }));
        recordSale('Quilt', 120);

        expect(service.startNewAuction()).toBe(true);

        const history = service.getHistory();
        expect(history.length).toBe(1);
        expect(history[0].auction.products[0].name).toBe('Quilt');
        expect(service.products.length).toBe(0);
        expect(service.purchases.length).toBe(0);
        expect(service.donations.length).toBe(0);
        expect(service.people.length).toBe(1);
    });

    it('should not save an auction with nothing recorded', () => {
        service.add(new Person({ firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' }));

        expect(service.startNewAuction()).toBe(false);
        expect(service.getHistory().length).toBe(0);
    });

    it('should total what each saved auction raised', () => {
        recordSale('Quilt', 120);
        recordSale('Pie', 30);

        const summary = service.getAuctionSummary(service.buildBackup());
        expect(summary.totalRaised).toBe(150);
        expect(summary.products).toBe(2);
        expect(summary.purchases).toBe(2);
    });

    it('should keep newest first, delete entries, and survive reset everything', () => {
        recordSale('First', 1);
        service.startNewAuction();
        recordSale('Second', 2);
        service.startNewAuction();

        let history = service.getHistory();
        expect(history.map(entry => entry.auction.products[0].name)).toEqual(['Second', 'First']);

        service.resetEverything();
        history = service.getHistory();
        expect(history.length).toBe(2);

        service.deleteHistoryEntry(history[0].id);
        expect(service.getHistory().map(entry => entry.auction.products[0].name)).toEqual(['First']);
    });

    it('should load a saved auction back as model instances', () => {
        service.add(new Person({ firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' }));
        recordSale('Quilt', 120);
        service.startNewAuction();

        service.applyBackup(service.getHistory()[0].auction);

        expect(service.products[0].name).toBe('Quilt');
        expect(service.people[0].name()).toBe('Jane Doe');
    });
});

describe('SettingsService damaged storage', () => {
    const create = () => {
        TestBed.configureTestingModule({
            providers: [SettingsService, ExcelService, provideLocationMocks()]
        });
        return TestBed.inject(SettingsService);
    };

    beforeEach(() => window.localStorage.clear());
    afterEach(() => window.localStorage.clear());

    it('should open with the other lists when one cannot be read, and keep its text', () => {
        window.localStorage.setItem('people', '[{"id":0,"firstNa');
        window.localStorage.setItem('products', '[{"id":0,"name":"Quilt"}]');

        const service = create();

        expect(service.people).toEqual([]);
        expect(service.products[0].name).toBe('Quilt');
        service.add(new Product({ name: 'Pie', description: 'desc' }));
        expect(window.localStorage.getItem('people-damaged')).toBe('[{"id":0,"firstNa');
    });

    it('should treat a value that is not a list as empty and skip empty entries', () => {
        window.localStorage.setItem('donations', '{"id":1}');
        window.localStorage.setItem('purchases', '[null,{"id":3,"productId":0,"purchasedBy":0,"amount":5}]');

        const service = create();

        expect(service.donations).toEqual([]);
        expect(service.purchases.map(purchase => purchase.id)).toEqual([3]);
    });
});

describe('SettingsService export all', () => {
    it('should export recorded donations and purchases', async () => {
        const service = TestBed.inject(SettingsService);
        // Stubbed at the file write, so the workbook itself is still built.
        const saveSpy = vi.spyOn(TestBed.inject(ExcelService) as any, 'saveAsExcelFile').mockReturnValue(undefined);
        service.add(new Person({ firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' }));
        service.add(new Product({ name: 'Quilt', description: 'Handmade' }));
        service.add(new Donation({ productId: 0, donatedBy: 0, estimatedValue: 50, creditTo: 0, minSellAmount: 10 }));
        service.add(new Purchase({ productId: 0, purchasedBy: 0, amount: 25 }));

        await service.exportAll();

        expect(saveSpy).toHaveBeenCalledTimes(1);
        const workbook = XLSX.read(saveSpy.mock.calls[0][0], { type: 'array' });
        const cells = workbook.SheetNames.map(name => XLSX.utils.sheet_to_csv(workbook.Sheets[name])).join();
        expect(cells).toContain('Jane Doe');
    });
});

describe('SettingsService history export', () => {
    let service: SettingsService;
    let excel: ExcelService;

    beforeEach(() => {
        window.localStorage.clear();
        TestBed.configureTestingModule({
            providers: [SettingsService, ExcelService, provideLocationMocks()]
        });
        service = TestBed.inject(SettingsService);
        excel = TestBed.inject(ExcelService);
    });

    afterEach(() => window.localStorage.clear());

    it('should export a summary sheet plus one sheet per saved auction', async () => {
        const spy = vi.spyOn(excel, 'exportAsExcelWorkbook').mockReturnValue(undefined);
        service.add(new Person({ firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' }));
        service.add(new Product({ name: 'Quilt', description: 'Handmade' }));
        service.add(new Purchase({ purchasedBy: 0, productId: 0, amount: 120 }));
        service.startNewAuction();

        await service.exportHistoryToExcel();

        const sheets = vi.mocked(spy).mock.lastCall[0];
        expect(sheets.length).toBe(2);
        expect(sheets[0].name).toBe('Summary');
        expect(sheets[0].rows[0]['Total Raised']).toBe('$120');
        expect(sheets[0].rows[0]['Purchases']).toBe(1);
        expect(sheets[1].rows[0]['Product Name']).toBe('Quilt');
        expect(sheets[1].rows[0]['Purchased By']).toBe('Jane Doe');
    });
});
