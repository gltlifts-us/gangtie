import shutil, os, sys
root = sys.argv[1]
src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'patch')
shutil.copytree(src, root, dirs_exist_ok=True)
p = os.path.join(root, 'main/CMakeLists.txt')
s = open(p).read()
old = ('    set(BOARD_DIR "bread-compact-wifi-s3cam")\n'
       '    set(BUILTIN_TEXT_FONT font_noto_sans_basic_16_4)\n'
       '    set(BUILTIN_ICON_FONT font_material_symbols_16_4)\n'
       '    set(DEFAULT_EMOJI_COLLECTION noto-color-emoji_64)')
new = ('    set(BOARD_DIR "bread-compact-wifi-s3cam")\n'
       '    set(BUILTIN_TEXT_FONT font_noto_sans_basic_14_1)\n'
       '    set(BUILTIN_ICON_FONT font_material_symbols_14_1)')
assert old in s, 'cmake block not found'
open(p, 'w').write(s.replace(old, new))
print('patch applied')
