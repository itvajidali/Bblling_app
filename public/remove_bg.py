from PIL import Image

try:
    img = Image.open('logo.png').convert('RGBA')
    datas = img.getdata()
    newData = []
    
    for item in datas:
        # Simple luminance / edge check for black backgrounds
        m = max(item[0], item[1], item[2])
        if m < 20: 
            newData.append((item[0], item[1], item[2], 0))  # purely transparent for dark black
        elif m < 60: 
            # Gradual transparency for edges
            alpha = int((m - 20) / 40.0 * 255)
            newData.append((item[0], item[1], item[2], alpha))
        else:
            newData.append(item)
            
    img.putdata(newData)
    img.save('logo.png', 'PNG')
    print('Background removed and saved successfully.')
except Exception as e:
    print('Failed:', str(e))
