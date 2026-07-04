from PIL import Image, ImageDraw

def create_icon(path, color, active=False):
    img = Image.new('RGBA', (81, 81), (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)
    if active:
        draw.rectangle([20, 20, 61, 61], fill=color, outline=color, width=3)
    else:
        draw.rectangle([20, 20, 61, 61], outline=color, width=2)
    img.save(path)

create_icon('tab-home.png', '#94A3B8')
create_icon('tab-home-active.png', '#2563EB', True)
create_icon('tab-holdings.png', '#94A3B8')
create_icon('tab-holdings-active.png', '#2563EB', True)
create_icon('tab-calendar.png', '#94A3B8')
create_icon('tab-calendar-active.png', '#2563EB', True)
create_icon('tab-mine.png', '#94A3B8')
create_icon('tab-mine-active.png', '#2563EB', True)
print('Icons created')
