import { describe, it, expect, beforeEach } from 'vitest';
import { Clarinet, Tx, Chain, Account, types } from '@hirosystems/clarinet-sdk';

const CONTRACT_NAME = 'genetic-trading-payment';

describe('Genetic Algorithm Trading & Payments Contract', () => {
  let chain;
  let accounts;
  let deployer;
  let user1;
  let user2;

  beforeEach(() => {
    const simnet = Clarinet.new();
    chain = simnet.chain;
    accounts = simnet.accounts;
    deployer = accounts.get('deployer');
    user1 = accounts.get('wallet_1');
    user2 = accounts.get('wallet_2');
  });

  describe('Population Management', () => {
    it('should initialize population successfully', () => {
      const populationSize = 10;
      
      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'initialize-population',
          [types.uint(populationSize)],
          deployer.address
        )
      ]);

      expect(block.receipts).toHaveLength(1);
      expect(block.receipts[0].result).toEqual(types.ok(types.bool(true)));
    });

    it('should reject population size exceeding maximum', () => {
      const populationSize = 150; // Exceeds MAX_POPULATION_SIZE of 100
      
      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'initialize-population',
          [types.uint(populationSize)],
          deployer.address
        )
      ]);

      expect(block.receipts[0].result).toEqual(types.err(types.uint(400)));
    });

    it('should only allow contract owner to initialize population', () => {
      const populationSize = 10;
      
      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'initialize-population',
          [types.uint(populationSize)],
          user1.address
        )
      ]);

      expect(block.receipts[0].result).toEqual(types.err(types.uint(401)));
    });
  });

  describe('Individual Management', () => {
    beforeEach(() => {
      // Initialize population before each test
      chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'initialize-population',
          [types.uint(5)],
          deployer.address
        )
      ]);
    });

    it('should retrieve individual data', () => {
      const individualId = 1;
      
      const result = chain.callReadOnlyFn(
        CONTRACT_NAME,
        'get-individual',
        [types.uint(individualId)],
        deployer.address
      );

      expect(result.result).toBeTruthy();
      expect(result.result.type).toBe('(some ');
    });

    it('should evaluate fitness for valid individual', () => {
      const individualId = 1;
      const marketData = [50, 60, 55, 65, 70, 45, 80, 75, 85, 90];
      
      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'evaluate-fitness',
          [
            types.uint(individualId),
            types.list(marketData.map(val => types.uint(val)))
          ],
          deployer.address
        )
      ]);

      expect(block.receipts[0].result.type).toBe('(ok ');
    });

    it('should return error for non-existent individual', () => {
      const individualId = 999;
      const marketData = [50, 60, 55, 65, 70, 45, 80, 75, 85, 90];
      
      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'evaluate-fitness',
          [
            types.uint(individualId),
            types.list(marketData.map(val => types.uint(val)))
          ],
          deployer.address
        )
      ]);

      expect(block.receipts[0].result).toEqual(types.err(types.uint(404)));
    });
  });

  describe('Trading Operations', () => {
    beforeEach(() => {
      chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'initialize-population',
          [types.uint(5)],
          deployer.address
        )
      ]);
    });

    it('should execute trade for valid individual', () => {
      const individualId = 1;
      const marketPrice = 50;
      const tradeAmount = 1000;
      
      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'execute-trade',
          [
            types.uint(individualId),
            types.uint(marketPrice),
            types.uint(tradeAmount)
          ],
          deployer.address
        )
      ]);

      expect(block.receipts[0].result.type).toBe('(ok ');
    });

    it('should reject trade with zero amount', () => {
      const individualId = 1;
      const marketPrice = 50;
      const tradeAmount = 0;
      
      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'execute-trade',
          [
            types.uint(individualId),
            types.uint(marketPrice),
            types.uint(tradeAmount)
          ],
          deployer.address
        )
      ]);

      expect(block.receipts[0].result).toEqual(types.err(types.uint(400)));
    });
  });

  describe('Genetic Operations', () => {
    beforeEach(() => {
      chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'initialize-population',
          [types.uint(5)],
          deployer.address
        )
      ]);
    });

    it('should perform crossover between two parents', () => {
      const parent1Id = 1;
      const parent2Id = 2;
      
      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'crossover',
          [types.uint(parent1Id), types.uint(parent2Id)],
          deployer.address
        )
      ]);

      expect(block.receipts[0].result.type).toBe('(ok ');
    });

    it('should mutate individual chromosome', () => {
      const individualId = 1;
      
      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'mutate',
          [types.uint(individualId)],
          deployer.address
        )
      ]);

      expect(block.receipts[0].result).toEqual(types.ok(types.bool(true)));
    });

    it('should evolve to next generation', () => {
      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'evolve-generation',
          [],
          deployer.address
        )
      ]);

      expect(block.receipts[0].result.type).toBe('(ok ');
    });
  });

  describe('Payment System', () => {
    it('should allow user deposit', () => {
      const depositAmount = 5000;
      
      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'deposit',
          [types.uint(depositAmount)],
          user1.address
        )
      ]);

      expect(block.receipts[0].result).toEqual(types.ok(types.bool(true)));
    });

    it('should track user balance after deposit', () => {
      const depositAmount = 5000;
      
      chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'deposit',
          [types.uint(depositAmount)],
          user1.address
        )
      ]);

      const balance = chain.callReadOnlyFn(
        CONTRACT_NAME,
        'get-user-balance',
        [types.principal(user1.address)],
        deployer.address
      );

      expect(balance.result).toEqual(types.uint(depositAmount));
    });

    it('should allow withdrawal with sufficient balance', () => {
      const depositAmount = 5000;
      const withdrawAmount = 2000;
      
      chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'deposit',
          [types.uint(depositAmount)],
          user1.address
        )
      ]);

      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'withdraw',
          [types.uint(withdrawAmount)],
          user1.address
        )
      ]);

      expect(block.receipts[0].result).toEqual(types.ok(types.bool(true)));
    });

    it('should reject withdrawal with insufficient balance', () => {
      const withdrawAmount = 1000;
      
      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'withdraw',
          [types.uint(withdrawAmount)],
          user1.address
        )
      ]);

      expect(block.receipts[0].result).toEqual(types.err(types.uint(402)));
    });

    it('should process payment for trading', () => {
      const depositAmount = 5000;
      const paymentAmount = 1000;
      
      // Setup: deposit funds and initialize population
      chain.mineBlock([
        Tx.contractCall(CONTRACT_NAME, 'deposit', [types.uint(depositAmount)], user1.address),
        Tx.contractCall(CONTRACT_NAME, 'initialize-population', [types.uint(5)], deployer.address)
      ]);

      const block = chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'pay-for-trading',
          [types.uint(1), types.uint(paymentAmount)],
          user1.address
        )
      ]);

      expect(block.receipts[0].result).toEqual(types.ok(types.bool(true)));
    });
  });

  describe('Read-Only Functions', () => {
    beforeEach(() => {
      chain.mineBlock([
        Tx.contractCall(
          CONTRACT_NAME,
          'initialize-population',
          [types.uint(5)],
          deployer.address
        )
      ]);
    });

    it('should return population statistics', () => {
      const stats = chain.callReadOnlyFn(
        CONTRACT_NAME,
        'get-population-stats',
        [],
        deployer.address
      );

      expect(stats.result.type).toBe('(tuple ');
    });

    it('should return trading strategy for individual', () => {
      const individualId = 1;
      
      const strategy = chain.callReadOnlyFn(
        CONTRACT_NAME,
        'get-trading-strategy',
        [types.uint(individualId)],
        deployer.address
      );

      expect(strategy.result).toBeTruthy();
    });

    it('should return zero balance for new user', () => {
      const balance = chain.callReadOnlyFn(
        CONTRACT_NAME,
        'get-user-balance',
        [types.principal(user2.address)],
        deployer.address
      );

      expect(balance.result).toEqual(types.uint(0));
    });
  });
});