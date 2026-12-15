package underground.survival;

/** Small reproducible non-cryptographic PRNG; state is stored in saves. */
final class DeterministicRandom {

    long state;

    DeterministicRandom(long seed) {
        state = seed == 0 ? 1 : seed;
    }

    int nextInt(int bound) {
        if (bound <= 0) {
            throw new IllegalArgumentException("bound");
        }

        state ^= state << 13;
        state ^= state >>> 7;
        state ^= state << 17;

        return (int) Long.remainderUnsigned(state, bound);
    }
}